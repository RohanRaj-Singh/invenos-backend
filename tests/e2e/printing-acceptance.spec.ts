import { test, expect } from '@playwright/test'
import { login } from './support/auth'

/**
 * Phase-gate acceptance from docs/architecture/printing-experience-finalization.md.
 *
 * These tests verify the browser-level behaviours the audits could not cover
 * from source: that Print-labelled actions lead to printable surfaces (never
 * attachment downloads), that the print action invokes the browser print
 * dialog, and that the workspace behaves at every breakpoint.
 */

test.describe('Printing acceptance', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
  })

  test('the sales invoice print page invokes the browser print dialog', async ({ page }) => {
    // The stub must survive the detail → print-page navigation, so it installs
    // on every document via addInitScript.
    await page.addInitScript(() => {
      (window as any).__printInvoked = false
      window.print = () => { (window as any).__printInvoked = true }
    })

    await page.goto('/sales')
    const firstRow = page.locator('table tbody tr').first()
    if ((await firstRow.count()) === 0) test.skip(true, 'No sales seeded for the authenticated company')

    // Rows navigate via their row handler, not an anchor.
    await firstRow.click()
    await page.waitForLoadState('networkidle')

    // The detail page's Print control leads to the print surface.
    const printNav = page.getByRole('link', { name: /^print/i }).or(page.getByRole('button', { name: /^print/i })).first()
    if ((await printNav.count()) === 0) test.skip(true, 'No print control available')
    await printNav.click()
    await page.waitForURL(/\/print/, { timeout: 15_000 })

    // The print surface's toolbar Print invokes the browser print dialog.
    await page.getByRole('button', { name: /^print/i }).first().click()
    expect(await page.evaluate(() => (window as any).__printInvoked)).toBe(true)
  })

  test('no print navigation returns an attachment response', async ({ page }) => {
    const attachments: string[] = []
    page.on('response', (response) => {
      const disposition = response.headers()['content-disposition'] ?? ''
      if (disposition.startsWith('attachment')) attachments.push(response.url())
    })

    await page.goto('/sales')
    const firstRow = page.locator('table tbody tr').first()
    if ((await firstRow.count()) === 0) test.skip(true, 'No sales seeded')

    await firstRow.click()
    await page.waitForLoadState('networkidle')

    const printControl = page.getByRole('button', { name: /^print/i }).first()
    if ((await printControl.count()) > 0) await printControl.click()

    await page.waitForLoadState('networkidle')
    expect(attachments, `attachment responses behind print navigation: ${attachments.join(', ')}`).toEqual([])
  })

  test('the workspace preview updates without reload and never shows an empty actual document', async ({ page }) => {
    await page.goto('/company/settings/printing')
    await expect(page.getByText(/Printing & Documents/i)).toBeVisible()

    // The preview must be present on load.
    await expect(page.getByText(/Sample data|Actual document/i).first()).toBeVisible()

    // "Latest real" either shows a real document or falls back to the sample
    // badge — never an empty frame labelled actual.
    const latestReal = page.getByRole('button', { name: /latest real/i })
    if (await latestReal.isVisible()) {
      await latestReal.click()
      await page.waitForTimeout(600)
      const badge = page.getByText(/Actual document|Sample data/i).first()
      await expect(badge).toBeVisible()
      // If it claims "Actual document" it must name the record.
      if ((await badge.textContent())?.includes('Actual document')) {
        await expect(page.getByText(/no .* recorded yet/i)).toHaveCount(0)
      }
    }
  })

  test('switching document type with unsaved edits asks before discarding', async ({ page }) => {
    await page.goto('/company/settings/printing')
    await expect(page.getByText(/Printing & Documents/i)).toBeVisible()

    // Open an editor and make a change.
    const newProfile = page.getByRole('button', { name: /new profile/i })
    if ((await newProfile.count()) === 0) test.skip(true, 'No profiles UI available')
    await newProfile.click()

    const nameInput = page.getByLabel(/profile name/i)
    if ((await nameInput.count()) === 0) test.skip(true, 'Profile editor not reachable')
    await nameInput.fill('Unsaved Probe Profile')

    // Switching document type must ask before discarding.
    const otherType = page.locator('button', { hasText: /Purchase Bill|POS Receipt/ }).first()
    await otherType.click()
    await expect(page.getByText(/discard unsaved changes/i)).toBeVisible()
    await page.getByRole('button', { name: /keep editing/i }).click()

    // Keep editing must preserve both the editor and the typed value.
    await expect(page.getByLabel(/profile name/i)).toHaveValue('Unsaved Probe Profile')
  })

  test('saving a thermal sale profile succeeds', async ({ page }) => {
    await page.goto('/company/settings/printing')
    await page.getByRole('tab', { name: /^Sales Invoice/ }).click()

    const rows = page.locator('section[aria-labelledby="profile-list-title"] .divide-y > div')
    const count = await rows.count()
    let opened = false

    for (let i = 0; i < count; i++) {
      const meta = await rows.nth(i).locator('p').nth(1).innerText()
      if (/Thermal/i.test(meta)) {
        await rows.nth(i).getByRole('button', { name: 'Edit' }).click()
        opened = true
        break
      }
    }

    if (!opened) test.skip(true, 'No thermal sale profile in this database')

    await page.getByRole('button', { name: 'Save profile' }).click()
    await expect(page.getByText('Profile updated', { exact: true })).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(0)
  })

  test('switching a print profile changes the URL and the PDF action, not the default', async ({ page }) => {
    await page.goto('/sales')
    const firstRow = page.locator('table tbody tr').first()
    if ((await firstRow.count()) === 0) test.skip(true, 'No sales seeded')
    await firstRow.click()
    await page.waitForURL(/\/sales\/\d+/)
    const saleId = page.url().match(/\/sales\/(\d+)/)?.[1]

    await page.goto(`/sales/${saleId}/print`)

    const cards = page.locator('aside button[aria-pressed]')
    if ((await cards.count()) < 2) test.skip(true, 'Need at least two sale profiles')

    const defaultCard = cards.filter({ hasText: 'Default' }).first()
    const defaultBefore = (await defaultCard.count()) > 0 ? await defaultCard.innerText() : ''

    await cards.nth(1).click()
    await page.waitForURL(/profile_id=/)
    const profileId = page.url().match(/profile_id=(\d+)/)?.[1]
    expect(profileId).toBeTruthy()

    const defaultAfterCard = page.locator('aside button[aria-pressed]').filter({ hasText: 'Default' }).first()
    const defaultAfter = (await defaultAfterCard.count()) > 0 ? await defaultAfterCard.innerText() : ''
    expect(defaultAfter).toBe(defaultBefore)

    await page.evaluate(() => {
      ;(window as any).__opened = null
      window.open = ((url: string) => {
        ;(window as any).__opened = url
        return null
      }) as any
    })

    await page.getByRole('button', { name: 'PDF', exact: true }).click()
    const opened = await page.evaluate(() => (window as any).__opened)
    expect(opened).toContain(`profile_id=${profileId}`)
  })

  test('the thermal settings preview and receipt workspace share the type scale', async ({ page }) => {
    await page.goto('/company/settings/printing')
    await page.getByRole('tab', { name: /^Sales Invoice/ }).click()

    const rows = page.locator('section[aria-labelledby="profile-list-title"] .divide-y > div')
    const count = await rows.count()
    let opened = false
    for (let i = 0; i < count; i++) {
      const meta = await rows.nth(i).locator('p').nth(1).innerText()
      if (/Thermal/i.test(meta)) {
        await rows.nth(i).getByRole('button', { name: 'Edit' }).click()
        opened = true
        break
      }
    }
    if (!opened) test.skip(true, 'No thermal sale profile')

    await expect(page.locator('.print-paper').first()).toHaveClass(/paper-thermal/)
    const readStyle = () => page.locator('.print-paper').first().evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        fontSize: style.fontSize,
        lineHeight: style.lineHeight,
        padding: style.padding,
        borderTopWidth: style.borderTopWidth,
        fontFamily: style.fontFamily,
      }
    })

    const settingsStyle = await readStyle()
    await page.getByRole('button', { name: 'Cancel' }).click()

    await page.goto('/sales')
    const firstRow = page.locator('table tbody tr').first()
    if ((await firstRow.count()) === 0) test.skip(true, 'No sales seeded')
    await firstRow.click()
    await page.waitForURL(/\/sales\/\d+/)
    const saleId = page.url().match(/\/sales\/(\d+)/)?.[1]

    await page.goto(`/sales/${saleId}/receipt-print`)
    const workspaceStyle = await readStyle()

    expect(workspaceStyle).toEqual(settingsStyle)
    expect(settingsStyle.fontSize).toBe('9px')
  })

  test('the workspace print media resets the preview scale and page padding', async ({ page }) => {
    await page.goto('/sales')
    const firstRow = page.locator('table tbody tr').first()
    if ((await firstRow.count()) === 0) test.skip(true, 'No sales seeded')
    await firstRow.click()
    await page.waitForURL(/\/sales\/\d+/)
    const saleId = page.url().match(/\/sales\/(\d+)/)?.[1]

    await page.goto(`/sales/${saleId}/receipt-print`)
    const paper = page.locator('.print-paper').first()
    await expect(paper).toBeVisible()
    await expect(paper).toHaveClass(/paper-thermal/)

    await page.emulateMedia({ media: 'print' })

    const transform = await page.locator('.print-preview-scale').first().evaluate((el) => getComputedStyle(el).transform)
    expect(transform).toBe('none')
    expect(await page.locator('.print-page').evaluate((el) => getComputedStyle(el).padding)).toBe('0px')
    expect(await page.locator('.print-workspace-grid').evaluate((el) => getComputedStyle(el).display)).toBe('block')

    const thermal = await paper.evaluate((el) => {
      const style = getComputedStyle(el)
      return {
        fontSize: style.fontSize,
        padding: style.padding,
        borderTopWidth: style.borderTopWidth,
      }
    })
    expect(thermal).toEqual({ fontSize: '9px', padding: '0px', borderTopWidth: '0px' })

    await page.emulateMedia({ media: 'screen' })
  })

  test('bulk Print opens the batch workspace for sales and purchases', async ({ page }) => {
    await page.goto('/sales')
    const saleRow = page.locator('table tbody tr').first()
    if ((await saleRow.count()) === 0) test.skip(true, 'No sales seeded')

    const saleChecks = page.locator('table tbody').getByRole('checkbox')
    await saleChecks.nth(0).check()
    if ((await saleChecks.count()) > 1) await saleChecks.nth(1).check()

    await page.getByRole('button', { name: 'Print', exact: true }).first().click()
    await page.waitForURL(/\/sales\/bulk\/print\?/)

    await expect(page.getByText(/Sales invoices?/).first()).toBeVisible()
    await expect(page.getByText(/\d+ documents?/).first()).toBeVisible()
    await expect(page.locator('.print-paper').first()).toBeVisible()

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(1)

    await page.goto('/purchases')
    const purchaseRow = page.locator('table tbody tr').first()
    if ((await purchaseRow.count()) === 0) return

    const purchaseChecks = page.locator('table tbody').getByRole('checkbox')
    await purchaseChecks.nth(0).check()
    if ((await purchaseChecks.count()) > 1) await purchaseChecks.nth(1).check()

    await page.getByRole('button', { name: 'Print', exact: true }).first().click()
    await page.waitForURL(/\/purchases\/bulk\/print\?/)

    await expect(page.getByText(/Purchase bills?/).first()).toBeVisible()
    await expect(page.locator('.print-paper').first()).toBeVisible()
  })

  test('a single-document batch workspace prints the preview, not the legacy PDF', async ({ page }) => {
    await page.goto('/sales')
    const firstRow = page.locator('table tbody tr').first()
    if ((await firstRow.count()) === 0) test.skip(true, 'No sales seeded')
    await firstRow.click()
    await page.waitForURL(/\/sales\/\d+/)
    const saleId = page.url().match(/\/sales\/(\d+)/)?.[1]

    let pdfRequested = false
    page.on('request', (request) => {
      if (request.url().includes('/sales/bulk/pdf')) pdfRequested = true
    })

    await page.goto(`/sales/bulk/print?ids[0]=${saleId}`)
    await expect(page.getByText(/Sales invoice/i).first()).toBeVisible()

    await page.evaluate(() => {
      ;(window as any).__printInvoked = false
      window.print = () => {
        ;(window as any).__printInvoked = true
      }
    })

    await page.getByRole('button', { name: 'Print', exact: true }).first().click()

    expect(await page.evaluate(() => (window as any).__printInvoked)).toBe(true)
    expect(pdfRequested, 'a one-document batch must not print the legacy PDF').toBe(false)
  })

  test('a multi-document batch prints every paper with the workspace style', async ({ page }) => {
    await page.goto('/sales')
    const checks = page.locator('table tbody').getByRole('checkbox')
    if ((await checks.count()) < 2) test.skip(true, 'Need at least two sales')

    await checks.nth(0).check()
    await checks.nth(1).check()
    await page.getByRole('button', { name: 'Print', exact: true }).first().click()
    await page.waitForURL(/\/sales\/bulk\/print\?/)

    let pdfRequested = false
    page.on('request', (request) => {
      if (request.url().includes('/sales/bulk/pdf')) pdfRequested = true
    })

    await page.evaluate(() => {
      ;(window as any).__printInvoked = false
      window.print = () => {
        ;(window as any).__printInvoked = true
      }
    })

    await page.getByRole('button', { name: 'Print all', exact: true }).first().click()

    expect(await page.evaluate(() => (window as any).__printInvoked)).toBe(true)
    expect(pdfRequested, 'multi-document print must not use the legacy PDF').toBe(false)
    await expect(page.locator('.print-only[aria-hidden="true"] .print-paper')).toHaveCount(1)
  })

  const viewports: [string, number, number][] = [
    ['desktop-1440', 1440, 900],
    ['laptop-1366', 1366, 768],
    ['tablet-768', 768, 1024],
    ['mobile-390', 390, 844],
    ['narrow-360', 360, 800],
  ]

  for (const [name, width, height] of viewports) {
    test(`workspace at ${name} has no page-level horizontal overflow`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.goto('/company/settings/printing')
      await expect(page.getByText(/Printing & Documents/i)).toBeVisible()
      await page.waitForTimeout(400)

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, `horizontal overflow of ${overflow}px at ${name}`).toBeLessThanOrEqual(1)
    })
  }
})
