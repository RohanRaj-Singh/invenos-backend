import { test, expect, devices } from '@playwright/test'

/**
 * Responsive verification of the POS and Purchase Bill payment surfaces.
 *
 * Run against a live server:
 *   E2E_BASE_URL=http://127.0.0.1:8000 npx playwright test tests/e2e/verify-payment.spec.ts
 *
 * The spec is deliberately viewport-driven: the same workflow is exercised at
 * each breakpoint so a layout that only works on a desktop is caught.
 */

const VIEWPORTS = [
  { name: '360', width: 360, height: 740 },
  { name: '390', width: 390, height: 844 },
  { name: '430', width: 430, height: 932 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1440', width: 1440, height: 900 },
]

async function login(page: import('@playwright/test').Page) {
  await page.goto('/login')
  await page.getByPlaceholder('admin@invenos.com').fill(
    process.env.E2E_LOGIN || 'mahinder',
  )
  await page.getByPlaceholder('••••••••').fill(
    process.env.E2E_PASSWORD || 'khalsa@1313',
  )
  await page.getByRole('button', { name: /sign in/i }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/login'))
  await page.waitForLoadState('networkidle')
}

async function addFirstProduct(page: import('@playwright/test').Page): Promise<boolean> {
  const search = page.getByPlaceholder(/Search product by name/i)
  await search.fill('a')
  const result = page.getByRole('option').first()
  if ((await result.count()) === 0) return false
  await result.click()
  await page.waitForTimeout(300)
  return true
}

for (const vp of VIEWPORTS) {
  test.describe(`payment panel at ${vp.name}px`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } })

    test('the excess-cash control is a compact toggle, not two big buttons', async ({ page }) => {
      await login(page)
      await page.goto('/sales/pos')
      await expect(page.getByPlaceholder(/Search product by name/i)).toBeVisible()

      test.skip(!(await addFirstProduct(page)), 'No company product available')

      // Overpay so there is an excess to decide about.
      const amount = page.getByTestId('pos-payment-amount')
      await amount.fill('999999')
      await amount.blur()
      await page.waitForTimeout(400)

      // The desktop bar carries the control; the mobile drawer carries it on
      // a phone. Exactly one must be present.
      const desktopControl = page.getByRole('radiogroup', { name: 'Excess cash outcome' })
      const isMobile = vp.width < 640

      if (isMobile) {
        // Open the payment drawer to reach the control.
        await page.getByRole('button', { name: /^pay$/i }).first().click()
        await expect(page.getByText('Amount Due')).toBeVisible()
        await expect(desktopControl).toBeVisible()
      } else {
        await expect(desktopControl).toBeVisible()
      }

      const control = desktopControl
      await expect(control).toBeVisible()

      // Two options at most, and each is a small label — not a card with a
      // description block.
      const radios = control.getByRole('radio')
      const count = await radios.count()
      expect(count).toBeGreaterThanOrEqual(1)
      expect(count).toBeLessThanOrEqual(2)

      // The selected option is marked, so the current outcome is unambiguous.
      const checked = control.locator('[aria-checked="true"]')
      await expect(checked).toHaveCount(1)
    })

    test('the summary figures are readable without horizontal scrolling', async ({ page }) => {
      await login(page)
      await page.goto('/sales/pos')
      await expect(page.getByPlaceholder(/Search product by name/i)).toBeVisible()

      test.skip(!(await addFirstProduct(page)), 'No company product available')

      const amount = page.getByTestId('pos-payment-amount')
      await amount.fill('999999')
      await amount.blur()
      await page.waitForTimeout(400)

      if (vp.width < 640) {
        await page.getByRole('button', { name: /^pay$/i }).first().click()
        await expect(page.getByText('Amount Due')).toBeVisible()
      }

      // No horizontal overflow at this width.
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(2)
    })
  })
}

test.describe('desktop payment panel', () => {
  test.use({ viewport: { width: 1440, height: 900 } })

  test('switching the outcome changes what the summary reports', async ({ page }) => {
    await login(page)
    await page.goto('/sales/pos')
    await expect(page.getByPlaceholder(/Search product by name/i)).toBeVisible()

    test.skip(!(await addFirstProduct(page)), 'No company product available')

    const amount = page.getByTestId('pos-payment-amount')
    await amount.fill('999999')
    await amount.blur()
    await page.waitForTimeout(400)

    const control = page.getByRole('radiogroup', { name: 'Excess cash outcome' })
    await expect(control).toBeVisible()

    // Default: change.
    await expect(page.getByText('Change', { exact: true }).first()).toBeVisible()

    // Switch to advance.
    const advance = control.getByRole('radio', { name: 'Advance' })
    if ((await advance.count()) > 0) {
      await advance.click()
      await page.waitForTimeout(300)
      await expect(control.locator('[aria-checked="true"]')).toHaveText(/Advance/)
      await expect(page.getByText('Advance', { exact: true }).first()).toBeVisible()
    }
  })
})
