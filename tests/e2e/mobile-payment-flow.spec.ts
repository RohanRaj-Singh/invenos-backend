import { test, expect } from '@playwright/test'

/**
 * The mobile payment sequence.
 *
 * The customer requirement is a consequence of the amount entered, so the
 * drawer must open without asking for one, and must ask only when a balance
 * actually remains.
 */
test.describe('mobile payment flow', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  const login = async (page: import('@playwright/test').Page) => {
    await page.goto('/login')
    await page.getByPlaceholder('admin@invenos.com').fill(process.env.E2E_LOGIN || 'mahinder')
    await page.getByPlaceholder('••••••••').fill(process.env.E2E_PASSWORD || 'khalsa@1313')
    await page.getByRole('button', { name: /sign in/i }).click()
    await page.waitForTimeout(3500)
  }

  const addProduct = async (page: import('@playwright/test').Page) => {
    await page.goto('/sales/pos')
    await page.waitForTimeout(2500)
    const search = page.getByPlaceholder(/Search product by name/i)
    await search.fill('Testing')
    await page.waitForTimeout(1200)
    const option = page.getByRole('option').first()
    test.skip((await option.count()) === 0, 'No company product available')
    await option.click()
    await page.waitForTimeout(800)
  }

  test('paying opens the drawer without asking for a customer first', async ({ page }) => {
    await login(page)
    await addProduct(page)

    // The Pay button must not be blocked by a missing customer.
    await page.getByRole('button', { name: /^pay$/i }).first().click()
    await expect(page.getByText('Amount Due')).toBeVisible()
  })

  test('a fully paid walk-in sale needs no customer', async ({ page }) => {
    await login(page)
    await addProduct(page)

    await page.getByRole('button', { name: /^pay$/i }).first().click()
    await expect(page.getByText('Amount Due')).toBeVisible()

    // No customer section while the bill is settled exactly.
    await expect(page.getByText(/Choose the customer/i)).toHaveCount(0)

    // Leave the amount blank: it means "exactly the bill".
    await page.getByRole('button', { name: /^complete sale$/i }).click()
    await page.waitForTimeout(2500)

    // The receipt proves the sale completed without a customer.
    await expect(page.getByText(/sale successful/i)).toBeVisible()
  })

  test('a partial payment asks for the customer and explains why', async ({ page }) => {
    await login(page)
    await addProduct(page)

    await page.getByRole('button', { name: /^pay$/i }).first().click()
    await expect(page.getByText('Amount Due')).toBeVisible()

    // Pay less than the total.
    const amount = page.locator('#mobile-payment-amount')
    await amount.fill('1')
    await page.waitForTimeout(700)

    // Now — and only now — the customer is requested.
    await expect(page.getByText(/leaves a balance of/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /create customer/i })).toBeVisible()
  })

  test('the customer is not asked again once the balance is settled', async ({ page }) => {
    await login(page)
    await addProduct(page)

    await page.getByRole('button', { name: /^pay$/i }).first().click()
    const amount = page.locator('#mobile-payment-amount')
    await amount.fill('1')
    await page.waitForTimeout(700)
    await expect(page.getByText(/leaves a balance of/i)).toBeVisible()

    // Settle the bill: the request disappears.
    await amount.fill('999999')
    await page.waitForTimeout(700)
    await expect(page.getByText(/leaves a balance of/i)).toHaveCount(0)
  })
})
