import { test, expect } from '@playwright/test'
import { login } from './support/auth'

/**
 * Sidebar accessibility across presentations.
 *
 * Desktop keeps the persistent rail; phones and small tablets open the same
 * navigation hierarchy in a left Drawer from the header menu or More.
 */

const menuButton = (page: Parameters<typeof login>[0]) =>
  page.getByRole('button', { name: 'Toggle navigation' })

test.describe('phone', () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true })

  test('menu and More open the full sidebar drawer', async ({ page }) => {
    await login(page)
    await page.goto('/')
    await expect(page.locator('nav[aria-label="Primary"]')).toBeVisible()

    await menuButton(page).click()
    const drawer = page.locator('[data-slot="drawer-side-popup"][data-open]')
    await expect(drawer).toBeVisible()
    await expect(page.getByLabel('Search navigation')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCount(0)
    await expect(menuButton(page)).toBeFocused()

    await page.locator('nav[aria-label="Primary"]').getByRole('button', { name: 'More' }).click()
    await expect(page.locator('[data-slot="drawer-side-popup"][data-open]')).toBeVisible()
  })

  test('search filters and navigation closes the drawer', async ({ page }) => {
    await login(page)
    await page.goto('/')
    await menuButton(page).click()
    await page.locator('[data-slot="drawer-side-popup"][data-open]').waitFor()

    await page.getByLabel('Search navigation').fill('purchase')
    await expect(page.getByText('Purchases', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('Payments', { exact: true }).first()).toBeHidden()

    await page.getByLabel('Search navigation').fill('sales list')
    await page.getByRole('navigation', { name: 'Modules' }).getByRole('link', { name: 'Sales List' }).click()
    await page.waitForURL('**/sales')
    await expect(page.locator('[data-slot="drawer-side-popup"][data-open]')).toHaveCount(0)
  })
})

test.describe('landscape phone', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })

  test('remains mobile and keeps the drawer reachable', async ({ page }) => {
    await login(page)
    await page.goto('/')
    await expect(page.locator('nav[aria-label="Primary"]')).toBeVisible()
    await expect(page.locator('[data-slot="sidebar"]')).toHaveCount(0)

    await menuButton(page).click()
    await expect(page.locator('[data-slot="drawer-side-popup"][data-open]')).toBeVisible()
  })
})

test.describe('tablet portrait', () => {
  test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true })

  test('full navigation stays discoverable', async ({ page }) => {
    await login(page)
    await page.goto('/')
    await expect(page.locator('nav[aria-label="Primary"]')).toBeVisible()

    await menuButton(page).click()
    await expect(page.locator('[data-slot="drawer-side-popup"][data-open]')).toBeVisible()
  })
})

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('persistent sidebar is visible by default and collapsible', async ({ page }) => {
    await login(page)
    await page.goto('/')
    const sidebar = page.locator('[data-slot="sidebar"]')
    await expect(sidebar).toBeVisible()
    await expect(page.locator('nav[aria-label="Primary"]')).toHaveCount(0)

    await menuButton(page).click()
    await expect(sidebar).toHaveCount(0)
    await menuButton(page).click()
    await expect(sidebar).toBeVisible()
  })

  test('narrow desktop keeps the sidebar instead of phone navigation', async ({ page }) => {
    await page.setViewportSize({ width: 500, height: 800 })
    await login(page)
    await page.goto('/')
    await expect(page.locator('[data-slot="sidebar"]')).toBeVisible()
    await expect(page.locator('nav[aria-label="Primary"]')).toHaveCount(0)
  })
})
