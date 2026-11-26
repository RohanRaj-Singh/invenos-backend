import { test, expect } from '@playwright/test'
import { login } from './support/auth'

test.describe('Payment scenarios', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
    await page.goto('/sales/pos')
  })

  test('partial payment keeps an outstanding balance', async ({ page }) => {
    const search = page.getByPlaceholder(/Search product by name/i)
    await search.fill('a')
    const result = page.getByRole('option').first()
    test.skip((await result.count()) === 0, 'No company product available')
    await result.click()

    await page.getByTestId('pos-payment-amount').fill('1')
    await page.getByRole('button', { name: /record sale/i }).click()
    await page.getByRole('button', { name: /^confirm/i }).click()

    await expect(page.getByText(/outstanding/i)).toBeVisible()
  })

  test('invalid discount is rejected by the server', async ({ page }) => {
    const search = page.getByPlaceholder(/Search product by name/i)
    await search.fill('a')
    const result = page.getByRole('option').first()
    test.skip((await result.count()) === 0, 'No company product available')
    await result.click()

    const discount = page.locator('input[type="number"]').first()
    await discount.fill('999999999')
    await page.getByRole('button', { name: /record sale/i }).click()
    await page.getByRole('button', { name: /^confirm/i }).click()

    await expect(page.getByText(/discount cannot be greater/i)).toBeVisible()
  })
})
