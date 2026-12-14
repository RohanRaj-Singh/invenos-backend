import { test, expect, type Page } from '@playwright/test'
import { login } from './support/auth'

/**
 * MobileActionBar foundation.
 *
 * These checks are read-only: they add a product to the client-side cart but
 * never submit a sale or purchase. A missing seeded product skips the
 * bar-specific assertions rather than failing on data.
 */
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

test.describe('MobileActionBar', () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true })

  test('POS bar owns the bottom edge and its spacer', async ({ page }) => {
    await login(page)
    await page.goto('/sales/pos')
    test.skip(!(await addFirstProduct(page)), 'no seeded product available')

    const bar = page.locator('[data-slot="mobile-action-bar"]')
    const spacer = page.locator('[data-slot="mobile-action-bar-spacer"]')
    await expect(bar).toBeVisible()

    const barBox = await bar.boundingBox()
    const spacerBox = await spacer.boundingBox()
    expect(barBox).not.toBeNull()
    expect(spacerBox).not.toBeNull()
    expect(Math.round(spacerBox!.height)).toBe(Math.round(barBox!.height))
    expect(Math.round(barBox!.y + barBox!.height)).toBe(page.viewportSize()!.height)
  })

  test('Purchase bar stacks above BottomNav', async ({ page }) => {
    await login(page)
    await page.goto('/purchases/new')
    test.skip(!(await addFirstProduct(page)), 'no seeded product available')

    const bar = page.locator('[data-slot="mobile-action-bar"]')
    await expect(bar).toBeVisible()
    const barBox = await bar.boundingBox()

    const navTop = await page.evaluate(() => {
      const nav = [...document.querySelectorAll('nav')].find((element) => {
        const style = getComputedStyle(element)
        return style.position === 'fixed' && style.bottom === '0px' && style.display !== 'none'
      })
      return nav ? nav.getBoundingClientRect().top : null
    })

    expect(barBox).not.toBeNull()
    expect(navTop).not.toBeNull()
    expect(barBox!.y + barBox!.height).toBeLessThanOrEqual(navTop! + 1)
  })

  test('desktop hides the mobile bar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await login(page)
    await page.goto('/sales/pos')
    await expect(page.locator('[data-slot="mobile-action-bar"]')).toBeHidden()
  })
})
