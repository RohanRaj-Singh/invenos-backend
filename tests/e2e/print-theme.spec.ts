import { test, expect } from '@playwright/test'
import { login } from './support/auth'

/**
 * The application chrome may be dark, but a printed document is always a light
 * paper. These checks pin both halves of that rule.
 */

test('paper stays light when the application is dark', async ({ page }) => {
  await login(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Toggle dark mode' }).click()

  await page.goto('/company/settings/printing')
  await expect(page.locator('html')).toHaveClass(/dark/)

  const paper = page.locator('.print-paper').first()
  await expect(paper).toBeVisible()
  await expect(paper).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(paper).toHaveCSS('color', 'rgb(17, 24, 39)')

  // The choice survives a full reload, including pages without AppLayout.
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
})

test.describe('system preference', () => {
  test.use({ colorScheme: 'dark' })

  test('dark applies without a stored choice and the paper stays light', async ({ page }) => {
    await login(page)
    await page.goto('/company/settings/printing')

    await expect(page.locator('html')).toHaveClass(/dark/)
    await expect(page.locator('.print-paper').first()).toHaveCSS(
      'background-color',
      'rgb(255, 255, 255)',
    )
  })
})
