import { expect, Page } from '@playwright/test'

export const credentials = {
  login: process.env.E2E_LOGIN || 'mahinder',
  password: process.env.E2E_PASSWORD || 'khalsa@1313',
}

export async function login(page: Page): Promise<void> {
  await page.goto('/login')
  await page.getByPlaceholder('admin@invenos.com').fill(credentials.login)
  await page.getByPlaceholder('••••••••').fill(credentials.password)
  await page.getByRole('button', { name: /sign in/i }).click()
  await page.waitForURL((url) => !url.pathname.startsWith('/login'))
  // The post-login destination is itself an Inertia visit; let it settle so a
  // following page.goto is not aborted mid-navigation.
  await page.waitForLoadState('networkidle')
}

export async function expectVisible(page: Page, text: string | RegExp): Promise<void> {
  await expect(page.getByText(text).first()).toBeVisible()
}
