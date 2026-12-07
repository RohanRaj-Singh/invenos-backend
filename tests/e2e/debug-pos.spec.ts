import { test, expect } from '@playwright/test'

test('debug: what does the POS page show', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message))

  await page.goto('/login')
  console.log('URL after goto:', page.url())

  await page.getByPlaceholder('admin@invenos.com').fill(
    process.env.E2E_LOGIN || 'mahinder',
  )
  await page.getByPlaceholder('••••••••').fill(
    process.env.E2E_PASSWORD || 'khalsa@1313',
  )
  await page.getByRole('button', { name: /sign in/i }).click()
  await page.waitForTimeout(4000)
  console.log('URL after login:', page.url())

  await page.goto('/sales/pos')
  await page.waitForTimeout(3000)
  console.log('URL after pos:', page.url())

  const search = page.getByPlaceholder(/Search product by name/i)
  console.log('search visible:', await search.count())

  await search.fill('a')
  await page.waitForTimeout(1200)
  const options = page.getByRole('option')
  console.log('option count:', await options.count())

  const bodyText = await page.locator('body').innerText()
  console.log('--- body (first 1500) ---')
  console.log(bodyText.slice(0, 1500))
  console.log('--- console errors ---')
  console.log(errors.slice(0, 20).join('\n'))
})
