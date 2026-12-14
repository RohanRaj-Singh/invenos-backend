import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  REPORT_CATALOG,
  REPORT_GROUP_LABELS,
  REPORT_GROUP_ORDER,
  reportPermissionAction,
} from '../../resources/js/features/reporting/report-catalog.ts'

test('report keys and destinations are unique', () => {
  const keys = REPORT_CATALOG.map((report) => report.key)
  const hrefs = REPORT_CATALOG.map((report) => report.href)
  assert.equal(new Set(keys).size, keys.length)
  assert.equal(new Set(hrefs).size, hrefs.length)
})

test('every report points at a /reports destination and has content', () => {
  for (const report of REPORT_CATALOG) {
    assert.ok(report.href.startsWith('/reports/'), `${report.href} is not a report route`)
    assert.ok(report.label.length > 0)
    assert.ok(report.description.length > 0)
  }
})

test('every declared group has a label, an order entry and at least one report', () => {
  for (const group of REPORT_GROUP_ORDER) {
    assert.ok(REPORT_GROUP_LABELS[group])
    assert.ok(REPORT_CATALOG.some((report) => report.group === group), `${group} is empty`)
  }
})

test('financial reports use the legacy viewFinancial key; others use view', () => {
  for (const report of REPORT_CATALOG) {
    assert.equal(reportPermissionAction(report), report.financial ? 'viewFinancial' : 'view')
  }
  assert.ok(REPORT_CATALOG.some((report) => report.financial))
  assert.ok(REPORT_CATALOG.some((report) => !report.financial))
})

test('the landing catalog covers the operational report routes', () => {
  const hrefs = new Set(REPORT_CATALOG.map((report) => report.href))
  for (const href of [
    '/reports/day-book',
    '/reports/sales',
    '/reports/purchases',
    '/reports/stock',
    '/reports/stock/ledger',
    '/reports/stock/low-stock',
    '/reports/party',
  ]) {
    assert.ok(hrefs.has(href), `${href} missing from the catalog`)
  }
})
