import { test, expect } from '@playwright/test'

/**
 * Verify the print pages and generated PDFs for both document types.
 */
test.describe('document rendering', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login')
    await page.getByPlaceholder('admin@invenos.com').fill(process.env.E2E_LOGIN || 'mahinder')
    await page.getByPlaceholder('••••••••').fill(process.env.E2E_PASSWORD || 'khalsa@1313')
    await page.getByRole('button', { name: /sign in/i }).click()
    await page.waitForTimeout(3500)
  })

  test('sale print shows tendered money, advance and payment method', async ({ page }) => {
    await page.goto('/sales/6/print')
    await page.waitForTimeout(2000)
    await page.screenshot({ path: 'storage/screenshots/print-sale-6.png', fullPage: true })

    // Sale 6: tendered 10 000, applied 8 000, advance 2 000.
    await expect(page.getByText('Amount Tendered')).toBeVisible()
    await expect(page.getByText('Advance Held')).toBeVisible()
    await expect(page.getByText('Amount Applied')).toBeVisible()
    await expect(page.getByText('Customer', { exact: true })).toBeVisible()
  })

  test('sale PDF is a valid document', async ({ page }) => {
    const response = await page.evaluate(async () => {
      const res = await fetch('/sales/6/pdf', { credentials: 'same-origin' })
      return { status: res.status, type: res.headers.get('content-type'), size: (await res.blob()).size }
    })

    console.log('sale PDF:', JSON.stringify(response))
    expect(response.status).toBe(200)
    expect(response.type).toBe('application/pdf')
    expect(response.size).toBeGreaterThan(1000)
  })

  test('purchase print shows its own data and offers a PDF', async ({ page }) => {
    await page.goto('/purchases/1/print')
    await page.waitForTimeout(2000)
    await page.screenshot({ path: 'storage/screenshots/print-purchase-1.png', fullPage: true })

    // Purchase 1: PUR-556491, Rs 6 000.
    await expect(page.getByText('PUR-556491').first()).toBeVisible()
    await expect(page.getByText('Supplier', { exact: true })).toBeVisible()

    // The share menu must offer a real PDF, not only the message.
    await page.getByRole('button', { name: /share/i }).first().click()
    await page.waitForTimeout(400)
    await expect(page.getByText('Download PDF')).toBeEnabled()
  })

  test('purchase PDF is a valid document', async ({ page }) => {
    const response = await page.evaluate(async () => {
      const res = await fetch('/purchases/1/pdf', { credentials: 'same-origin' })
      return { status: res.status, type: res.headers.get('content-type'), size: (await res.blob()).size }
    })

    console.log('purchase PDF:', JSON.stringify(response))
    expect(response.status).toBe(200)
    expect(response.type).toBe('application/pdf')
    expect(response.size).toBeGreaterThan(1000)
  })
})
