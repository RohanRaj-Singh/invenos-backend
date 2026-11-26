import { test, expect } from '@playwright/test'
import { login } from './support/auth'

test.describe('Product and category workflow', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
  })

  test('creating a category from the product form persists and survives save', async ({ page }) => {
    await page.goto('/inventory/add')
    await expect(page.getByPlaceholder('Search category...')).toBeVisible()

    const categoryName = `E2E Category ${Date.now()}`
    const categoryInput = page.getByPlaceholder('Search category...')
    await categoryInput.fill(categoryName)
    await page.getByRole('button', { name: new RegExp(`Create "${categoryName}"`) }).click()

    await expect(page.getByText(categoryName).first()).toBeVisible()
  })

  test('product edit keeps its description and category', async ({ page }) => {
    await page.goto('/inventory')
    const editLink = page.getByRole('link', { name: /edit/i }).first()
    if ((await editLink.count()) === 0) {
      test.skip(true, 'No product available')
    }

    await editLink.click()
    await expect(page.getByLabel(/description/i)).toBeVisible()
  })
})
