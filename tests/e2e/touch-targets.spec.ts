import { test, expect, type Page } from '@playwright/test'
import { login } from './support/auth'

/**
 * Touch-target policy.
 *
 * Coarse-pointer devices get a 44px interaction box; fine-pointer desktops keep
 * their compact density. Dimensions are measured from the rendered boxes, not
 * from class names.
 */

const menuButton = (page: Page) => page.getByRole('button', { name: 'Toggle navigation' })

async function addFirstProduct(page: Page): Promise<boolean> {
  const search = page.getByPlaceholder(/Search product/i).first()
  await search.waitFor()
  await search.fill('Testing')

  const option = page.getByRole('option').first()
  await option.waitFor({ timeout: 8_000 }).catch(() => undefined)
  if ((await option.count()) === 0) return false

  await option.click()
  return true
}

async function checkboxHitAt(page: Page, offset: number): Promise<boolean | null> {
  return page.evaluate((offset) => {
    const checkbox = [...document.querySelectorAll('[data-slot="checkbox"]')].find(
      (element) => element.getBoundingClientRect().width > 0,
    )
    if (!checkbox) return null
    const rect = checkbox.getBoundingClientRect()
    const hit = document.elementFromPoint(rect.left + rect.width / 2 + offset, rect.top + rect.height / 2)
    return hit === checkbox || checkbox.contains(hit)
  }, offset)
}

test.describe('coarse pointer (phone/tablet)', () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true })

  test('shared controls meet the touch policy', async ({ page }) => {
    await login(page)
    await page.goto('/')
    const menu = await menuButton(page).boundingBox()
    expect(menu?.width).toBeGreaterThanOrEqual(44)
    expect(menu?.height).toBeGreaterThanOrEqual(44)

    const home = await page.locator('nav[aria-label="Primary"]').getByRole('button', { name: 'Home' }).boundingBox()
    expect(home?.height).toBeGreaterThanOrEqual(48)

    await menuButton(page).click()
    await page.locator('[data-slot="drawer-side-popup"][data-open]').waitFor()
    const row = await page
      .locator('nav[aria-label="Modules"] a, nav[aria-label="Modules"] button')
      .first()
      .boundingBox()
    expect(row?.height).toBeGreaterThanOrEqual(44)
    await page.keyboard.press('Escape')

    await page.goto('/sales')
    expect(await checkboxHitAt(page, 13)).toBe(true)
  })

  test('POS cart controls meet the touch policy', async ({ page }) => {
    await login(page)
    await page.goto('/sales/pos')
    test.skip(!(await addFirstProduct(page)), 'no seeded product available')

    for (const name of ['Decrease quantity', 'Increase quantity', 'Clear cart']) {
      const box = await page.getByRole('button', { name }).boundingBox()
      expect(box?.width, name).toBeGreaterThanOrEqual(44)
      expect(box?.height, name).toBeGreaterThanOrEqual(44)
    }
  })

  test('tablet portrait keeps touch sizing', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await login(page)
    await page.goto('/')
    const menu = await menuButton(page).boundingBox()
    expect(menu?.height).toBeGreaterThanOrEqual(44)
  })
})

test.describe('fine pointer (desktop)', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('desktop keeps its compact density', async ({ page }) => {
    await login(page)
    await page.goto('/')

    const menu = await menuButton(page).boundingBox()
    expect(menu?.height).toBeLessThan(44)

    const row = await page
      .locator('nav[aria-label="Modules"] a, nav[aria-label="Modules"] button')
      .first()
      .boundingBox()
    expect(row?.height).toBeLessThan(44)

    await page.goto('/sales')
    expect(await checkboxHitAt(page, 13)).toBe(false)
  })
})
