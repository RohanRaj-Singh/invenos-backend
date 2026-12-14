import { test, expect } from '@playwright/test'
import { login } from './support/auth'

/**
 * The Reports section is a collapsible group, so the landing page needs its
 * own destination, and financial children must use the legacy camelCase
 * permission key the frontend map actually exposes.
 */
test('reports menu exposes the overview and financial reports', async ({ page }) => {
  await login(page)
  await page.goto('/')

  const section = page.locator('aside nav[aria-label="Modules"]')
  const toggle = section.getByRole('button', { name: 'Reports' })
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
    await toggle.click()
  }

  await expect(section.getByRole('link', { name: 'All Reports' })).toBeVisible()
  await expect(section.getByRole('link', { name: 'Balance Sheet' })).toBeVisible()

  await section.getByRole('link', { name: 'All Reports' }).click()
  await page.waitForURL('**/reports')
  await expect(page.locator('main button')).toHaveCount(14)
})
