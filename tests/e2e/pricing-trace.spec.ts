import { test } from '@playwright/test'

/**
 * Reproduce the "Rs 799.83" pricing discrepancy.
 *
 * Adds the Testing product, then walks through unit switches and fractional
 * quantities, reading the unit price and line total the operator actually
 * sees at each step.
 */
test('trace pricing through unit switching and fractional quantities', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message))

  await page.setViewportSize({ width: 1440, height: 900 })

  await page.goto('/login')
  await page.getByPlaceholder('admin@invenos.com').fill(process.env.E2E_LOGIN || 'mahinder')
  await page.getByPlaceholder('••••••••').fill(process.env.E2E_PASSWORD || 'khalsa@1313')
  await page.getByRole('button', { name: /sign in/i }).click()
  await page.waitForTimeout(3500)

  await page.goto('/sales/pos')
  await page.waitForTimeout(2500)

  const search = page.getByPlaceholder(/Search product by name/i)
  await search.fill('Testing')
  await page.waitForTimeout(1200)
  const option = page.getByRole('option').first()
  if ((await option.count()) === 0) {
    console.log('NO PRODUCT FOUND')
    return
  }
  await option.click()
  await page.waitForTimeout(800)

  const readRow = async () => {
    // Read the unit selector value, the quantity, the unit price and the total.
    const unitSel = page.locator('table select').first()
    const unit = (await unitSel.count()) > 0
      ? await unitSel.evaluate((el) => (el as HTMLSelectElement).selectedOptions[0]?.textContent ?? '')
      : '(single unit)'
    const qty = await page.locator('table tbody tr').first().locator('td').nth(3).innerText()
    const price = await page.locator('table tbody tr').first().locator('td').nth(4).innerText()
    const total = await page.locator('table tbody tr').first().locator('td').nth(6).innerText()
    const summary = await page.locator('text=/GRAND TOTAL/i').first().innerText().catch(() => '(no grand total)')
    console.log(`  unit=${unit.trim()} | qty=${qty.trim()} | price=${price.trim()} | total=${total.trim()} | ${summary.trim()}`)
  }

  console.log('--- initial state ---')
  await readRow()

  // List the unit options available.
  const unitSel = page.locator('table select').first()
  if ((await unitSel.count()) > 0) {
    const opts = await unitSel.evaluate((el) =>
      Array.from((el as HTMLSelectElement).options).map((o) => `${o.value}=${o.textContent}`),
    )
    console.log('unit options:', JSON.stringify(opts))
  } else {
    console.log('unit control: static label (single unit)')
  }

  // Switch to each available unit in turn, twice, and read the numbers.
  if ((await unitSel.count()) > 0) {
    const optionValues = await unitSel.evaluate((el) =>
      Array.from((el as HTMLSelectElement).options).map((o) => o.value),
    )

    for (const pass of [1, 2]) {
      for (const value of optionValues) {
        await unitSel.selectOption(value)
        await page.waitForTimeout(500)
        console.log(`pass ${pass} after switching to "${value}":`)
        await readRow()
      }
    }

    // Fractional quantity via the stepper.
    console.log('--- stepping quantity ---')
    const plus = page.getByRole('button', { name: /increase quantity/i }).first()
    for (let i = 0; i < 3; i++) {
      await plus.click()
      await page.waitForTimeout(300)
      await readRow()
    }
  }

  console.log('--- page errors ---')
  console.log(errors.length ? errors.join('\n') : '(none)')

  await page.screenshot({ path: 'storage/screenshots/pricing-trace.png' })
})
