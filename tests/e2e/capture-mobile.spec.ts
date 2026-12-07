import { test } from '@playwright/test'

const WIDTHS = [360, 390, 430]

for (const width of WIDTHS) {
  test(`capture POS at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })

    await page.goto('/login')
    await page.getByPlaceholder('admin@invenos.com').fill(
      process.env.E2E_LOGIN || 'mahinder',
    )
    await page.getByPlaceholder('••••••••').fill(
      process.env.E2E_PASSWORD || 'khalsa@1313',
    )
    await page.getByRole('button', { name: /sign in/i }).click()
    await page.waitForTimeout(3500)

    await page.goto('/sales/pos')
    await page.waitForTimeout(2500)

    // Add a product so the checkout bar renders.
    const search = page.getByPlaceholder(/Search product by name/i)
    await search.fill('Testing')
    await page.waitForTimeout(1200)
    const option = page.getByRole('option').first()
    if ((await option.count()) > 0) {
      await option.click()
      await page.waitForTimeout(800)
    } else {
      console.log(`no product option at ${width}px`)
    }

    await page.screenshot({ path: `storage/screenshots/pos-${width}-cart.png` })

    // Open the payment drawer.
    const pay = page.getByRole('button', { name: /^pay$/i }).first()
    if ((await pay.count()) > 0) {
      await pay.click()
      await page.waitForTimeout(900)
      await page.screenshot({ path: `storage/screenshots/pos-${width}-payment.png` })
    } else {
      console.log(`no Pay button at ${width}px`)
    }
  })
}
