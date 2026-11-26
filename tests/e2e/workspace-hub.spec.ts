import { test, expect } from '@playwright/test'
import { login } from './support/auth'

test.describe('Workspace hub', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
    await page.goto('/workspace')
  })

  test('the hub is one page with companies and no second shell', async ({ page }) => {
    await expect(page.getByRole('link', { name: 'Home' })).toBeVisible()

    // The retired console must not reappear as a nav entry.
    await expect(page.getByRole('link', { name: /platform console/i })).toHaveCount(0)
    await expect(page.getByRole('link', { name: /manage business group/i })).toHaveCount(0)
  })

  test('creating a company opens a dialog rather than a second page', async ({ page }) => {
    const newCompany = page.getByRole('button', { name: /new company/i }).first()

    if ((await newCompany.count()) === 0) {
      test.skip(true, 'Signed-in user cannot create companies')
    }

    await newCompany.click()

    await expect(page.getByRole('heading', { name: /new company/i })).toBeVisible()
    await expect(page.getByLabel('Name', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Short code', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: /cancel/i }).click()
    await expect(page.getByRole('heading', { name: /new company/i })).toHaveCount(0)
  })

  test('system tools are reachable from the hub for platform admins', async ({ page }) => {
    const systemLink = page.getByRole('button', { name: /system health/i }).first()

    if ((await systemLink.count()) === 0) {
      test.skip(true, 'Signed-in user is not a platform administrator')
    }

    await systemLink.click()
    await expect(page).toHaveURL(/\/utilities\/system-health/)
    await expect(page.getByText(/system health/i).first()).toBeVisible()
  })
})
