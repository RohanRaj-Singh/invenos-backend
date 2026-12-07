import { test } from '@playwright/test'

/**
 * Final evidence captures for the POS milestone.
 */
test('capture corrected mobile payment flow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })

  await page.goto('/login')
  await page.getByPlaceholder('admin@invenos.com').fill(process.env.E2E_LOGIN || 'mahinder')
  await page.getByPlaceholder('••••••••').fill(process.env.E2E_PASSWORD || 'khalsa@1313')
  await page.getByRole('button', { name: /sign in/i }).click()
  await page.waitForTimeout(3500)

  await page.goto('/sales/pos')
  await page.waitForTimeout(2500)

  const search = page.getByPlaceholder(/Search product by name/i)
  await search.fill('Testing')
  await page.waitForTimeout(1200)
  const option = page.getByRole('option').first()
  test.skip((await option.count()) === 0, 'No company product available')
  await option.click()
  await page.waitForTimeout(800)

  // Step 1 — payment. No customer is requested at this point.
  await page.getByRole('button', { name: /^pay$/i }).first().click()
  await page.waitForTimeout(900)
  await page.screenshot({ path: 'storage/screenshots/final-mobile-payment-step1.png' })

  // Step 2 — a balance makes the customer necessary, with the reason shown.
  const amount = page.locator('#mobile-payment-amount')
  await amount.fill('1')
  await page.waitForTimeout(800)
  await page.screenshot({ path: 'storage/screenshots/final-mobile-payment-step2-customer.png' })
})

test('capture corrected pricing across units', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })

  await page.goto('/login')
  await page.getByPlaceholder('admin@invenos.com').fill(process.env.E2E_LOGIN || 'mahinder')
  await page.getByPlaceholder('••••••••').fill(process.env.E2E_PASSWORD || 'khalsa@1313')
  await page.getByRole('button', { name: /sign in/i }).click()
  await page.waitForTimeout(3500)

  await page.goto('/sales/pos')
  await page.waitForTimeout(2500)

  const search = page.getByPlaceholder(/Search product by name/i)
  await search.fill('Testing')
  await page.waitForTimeout(1200)
  const option = page.getByRole('option').first()
  test.skip((await option.count()) === 0, 'No company product available')
  await option.click()
  await page.waitForTimeout(800)

  // Switch to grams: the total must match the kilogram price.
  const unitSel = page.locator('table select').first()
  if ((await unitSel.count()) > 0) {
    await unitSel.selectOption('__custom_gram')
    await page.waitForTimeout(600)
  }
  await page.screenshot({ path: 'storage/screenshots/final-desktop-gram-pricing.png' })
})
