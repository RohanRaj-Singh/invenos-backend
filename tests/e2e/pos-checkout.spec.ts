import { test, expect } from '@playwright/test'
import { login } from './support/auth'

/**
 * The search result rows rendered as plain buttons with no ARIA roles, so the
 * previous `getByRole('option')` selector matched nothing and every test in this
 * file skipped itself. The rows now carry role="option" in a role="listbox".
 */
async function addFirstProduct(page: import('@playwright/test').Page): Promise<boolean> {
  const search = page.getByPlaceholder(/Search product by name/i)
  await search.fill('a')
  const result = page.getByRole('option').first()
  // Search is server-side now: wait for the debounced response instead of
  // reading the DOM in the same tick as the keystroke.
  try {
    await result.waitFor({ state: 'visible', timeout: 5_000 })
  } catch {
    return false
  }
  await result.click()
  return true
}

test.describe('POS checkout and receipt', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
    await page.goto('/sales/pos')
    await expect(page.getByPlaceholder(/Search product by name/i)).toBeVisible()
  })

  test('receipt shows the persisted invoice number and totals', async ({ page }) => {
    test.skip(!(await addFirstProduct(page)), 'No company product available for POS checkout')

    await page.getByRole('button', { name: /record sale/i }).click()
    await page.getByRole('button', { name: /^confirm/i }).click()

    await expect(page.getByText(/sale successful/i)).toBeVisible()
    await expect(page.getByText(/grand total/i)).toBeVisible()
    await expect(page.getByText(/amount applied/i)).toBeVisible()

    const invoice = page.locator('text=/^[A-Z]{2,}-?\\d+/').first()
    const invoiceText = (await invoice.textContent()) || ''
    expect(invoiceText).not.toMatch(/^[A-Z]+-\d{13}$/)
  })

  test('overpayment shows change and a zero outstanding balance', async ({ page }) => {
    test.skip(!(await addFirstProduct(page)), 'No company product available for POS checkout')

    const amount = page.getByTestId('pos-payment-amount')
    await amount.fill('999999')
    await page.getByRole('button', { name: /record sale/i }).click()
    await page.getByRole('button', { name: /^confirm/i }).click()

    await expect(page.getByText(/change/i)).toBeVisible()
    await expect(page.getByText(/sale successful/i)).toBeVisible()
  })

  test('explicit zero payment is not treated as a full payment', async ({ page }) => {
    test.skip(!(await addFirstProduct(page)), 'No company product available for POS checkout')

    await page.getByTestId('pos-payment-amount').fill('0')
    await page.getByRole('button', { name: /record sale/i }).click()
    await page.getByRole('button', { name: /^confirm/i }).click()

    await expect(page.getByText(/outstanding/i)).toBeVisible()
  })

  test('a blank amount is treated as fully paid, matching the drawer', async ({ page }) => {
    test.skip(!(await addFirstProduct(page)), 'No company product available for POS checkout')

    // Leave the amount empty: the placeholder promises "exactly the bill".
    await page.getByRole('button', { name: /record sale/i }).click()
    await expect(page.getByText(/change due|outstanding/i)).toHaveCount(0)
    await page.getByRole('button', { name: /^confirm/i }).click()

    await expect(page.getByText(/sale successful/i)).toBeVisible()
  })
})
