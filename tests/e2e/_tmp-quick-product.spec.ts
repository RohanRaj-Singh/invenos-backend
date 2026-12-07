import { test } from '@playwright/test'
import { login } from './support/auth'

test('create a missing product from Purchase and see whether it reaches the cart', async ({ page }) => {
  const name = `ZZ Probe Purchase ${Date.now()}`
  let responseBody = ''

  page.on('response', async (response) => {
    if (response.url().endsWith('/inventory') && response.request().method() === 'POST') {
      console.log('INVENTORY RESPONSE', response.status())
      responseBody = await response.text().catch(() => '')
    }
  })

  await login(page)
  await page.goto('/purchases/new')

  const search = page.getByPlaceholder(/Search product by name or SKU/i)
  await search.fill(name)
  await page.getByRole('button', { name: new RegExp(`Create.*${name.slice(0, 12)}`, 'i') }).click()

  await page.getByText('New product').first().waitFor()
  await page.getByLabel(/Purchase cost/i).fill('50')
  await page.getByRole('button', { name: /Save product/i }).click()
  await page.waitForTimeout(5500)

  const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ')
  console.log('PURCHASE PRODUCT STILL IN PAGE', body.includes(name))
  console.log('PURCHASE CART SNIPPET', body.slice(body.indexOf(name) - 100, body.indexOf(name) + 220))
  console.log('PURCHASE RESPONSE', responseBody.slice(0, 300))
})

test('create a missing product from POS and see whether it reaches the cart', async ({ page }) => {
  const name = `ZZ Probe Product ${Date.now()}`
  let responseBody = ''

  page.on('response', async (response) => {
    if (response.url().endsWith('/inventory') && response.request().method() === 'POST') {
      console.log('INVENTORY RESPONSE', response.status())
      responseBody = await response.text().catch(() => '')
      console.log('INVENTORY BODY', responseBody.slice(0, 500))
    }
  })
  page.on('console', (message) => {
    if (message.type() === 'error') console.log('CONSOLE ERROR', message.text())
  })

  await login(page)
  await page.goto('/sales/pos')

  const search = page.getByPlaceholder(/Search product by name/i)
  await search.fill(name)
  await page.getByRole('button', { name: new RegExp(`Create.*${name.slice(0, 12)}`, 'i') }).click()

  await page.getByRole('heading', { name: 'New product' }).or(page.getByText('New product')).first().waitFor()
  await page.getByLabel(/Selling price/i).fill('100')
  await page.getByRole('button', { name: /Save product/i }).click()
  await page.waitForTimeout(5500)

  const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ')
  console.log('PRODUCT STILL IN PAGE AFTER TOAST', body.includes(name))
  console.log('CART SNIPPET', body.slice(body.indexOf(name) - 100, body.indexOf(name) + 200))
  console.log('RESPONSE BODY', responseBody.slice(0, 300))
})
