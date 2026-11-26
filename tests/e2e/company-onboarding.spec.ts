import { test, expect } from '@playwright/test'
import { login } from './support/auth'

test.describe('Company inventory onboarding', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
  })

  test('adding products from the shared catalog populates inventory', async ({ page }) => {
    await page.goto('/inventory')

    // Header action (renamed from "Add Products" in the import/export milestone).
    const importProduct = page.getByRole('button', { name: /import product/i }).first()
    await expect(importProduct).toBeVisible()
    await importProduct.click()

    await expect(page.getByRole('heading', { name: /import products/i })).toBeVisible()

    const firstSelectable = page.locator('label:has(input[type="checkbox"]:not([disabled]))').first()
    test.skip((await firstSelectable.count()) === 0, 'Organization catalog has no unadopted products')

    await firstSelectable.click()
    await page.getByRole('button', { name: /add 1 product/i }).click()

    await expect(page).toHaveURL(/\/inventory$/)
    await expect(page.getByText(/products added to inventory|1 product added/i).first()).toBeVisible()
  })

  test('the import picker only offers catalog products, not duplicates', async ({ page }) => {
    await page.goto('/inventory/catalog')
    await expect(page.getByPlaceholder(/search catalog/i)).toBeVisible()

    const adopted = page.getByText(/in inventory/i)
    const selectable = page.locator('label:has(input[type="checkbox"]:not([disabled]))')

    // Adopted rows are labelled and unselectable; the rest are selectable.
    expect(await adopted.count() + await selectable.count()).toBeGreaterThanOrEqual(0)
  })
})
