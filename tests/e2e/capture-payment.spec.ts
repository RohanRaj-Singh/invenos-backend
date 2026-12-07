import { test } from '@playwright/test'

/**
 * Capture the payment surfaces with an overpayment, so the excess-cash control
 * is actually on screen.
 */
for (const [label, width] of [['390', 390], ['1440', 1440]] as const) {
  test(`capture payment at ${label}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 640 ? 844 : 900 })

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

    const search = page.getByPlaceholder(/Search product by name/i)
    await search.fill('Testing')
    await page.waitForTimeout(1200)
    const option = page.getByRole('option').first()
    if ((await option.count()) === 0) {
      console.log('no product')
      return
    }
    await option.click()
    await page.waitForTimeout(800)

    // Select a customer so a balance is allowed.
    const partyTrigger = page.getByRole('button', { name: /walk-in customer/i }).first()
    if ((await partyTrigger.count()) > 0) {
      await partyTrigger.click()
      await page.waitForTimeout(500)
      const createBtn = page.getByRole('button', { name: /create customer/i }).first()
      if ((await createBtn.count()) > 0) {
        await createBtn.click()
        await page.waitForTimeout(600)
        await page.getByLabel('Name', { exact: true }).first().fill('E2E Cashier')
        await page.getByRole('button', { name: /save customer/i }).click()
        await page.waitForTimeout(1200)
      }
    }

    // Overpay so the excess control appears.
    const amount = page.getByTestId('pos-payment-amount')
    if ((await amount.count()) > 0) {
      await amount.fill('999999')
      await amount.blur()
      await page.waitForTimeout(600)
      await page.screenshot({ path: `storage/screenshots/pay-${label}-desktop.png` })
    } else {
      // Mobile: the amount lives in the drawer.
      const pay = page.getByRole('button', { name: /^pay$/i }).first()
      await pay.click()
      await page.waitForTimeout(900)
      const mobileAmount = page.locator('#mobile-payment-amount')
      await mobileAmount.fill('999999')
      await page.waitForTimeout(700)
      await page.screenshot({ path: `storage/screenshots/pay-${label}-drawer.png` })
    }
  })
}
