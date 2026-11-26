import { test, expect } from '@playwright/test'
import { login } from './support/auth'

test.describe('Product spreadsheet import wizard', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
  })

  test('upload step offers the template and validates empty submissions', async ({ page }) => {
    await page.goto('/inventory/import')

    await expect(page.getByRole('heading', { name: /import products/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /import template/i })).toBeVisible()

    // No file selected yet: Continue must be inert.
    const continueButton = page.getByRole('button', { name: /^continue$/i })
    await expect(continueButton).toBeDisabled()
  })

  test('uploading a CSV advances to the preview with row totals', async ({ page }) => {
    await page.goto('/inventory/import')

    const csv = 'Product Name,SKU,Selling Price\nE2E Green Tea,E2E-GT-1,150\nE2E Coffee,E2E-COF-1,900\n'

    await page.setInputFiles('input[type="file"]', {
      name: 'e2e-products.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csv),
    })

    await page.getByRole('button', { name: /^continue$/i }).click()

    await expect(page.getByRole('heading', { name: /preview/i })).toBeVisible()
    await expect(page.getByText(/e2e-products\.csv/i)).toBeVisible()
    await expect(page.getByText(/^Rows$/)).toBeVisible()
    await expect(page.getByText(/^Ready$/)).toBeVisible()
  })

  test('mapping auto-detects the product name and SKU columns', async ({ page }) => {
    await page.goto('/inventory/import')

    const csv = 'Product Name,SKU\nE2E Mapped Product,E2E-MAP-1\n'

    await page.setInputFiles('input[type="file"]', {
      name: 'e2e-mapping.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csv),
    })
    await page.getByRole('button', { name: /^continue$/i }).click()

    await page.getByRole('button', { name: /map columns/i }).click()

    await expect(page.getByRole('heading', { name: /map columns/i })).toBeVisible()

    const selects = page.locator('select')
    await expect(selects.first()).not.toHaveValue('')
  })

  test('the export action exists on the inventory page', async ({ page }) => {
    await page.goto('/inventory')

    await expect(page.getByRole('button', { name: /export/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /import product/i })).toBeVisible()
  })
})
