import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  FOCUSED_WORKFLOWS,
  FOCUSED_WORKFLOW_FAMILIES,
  WORKFLOW_PRESENTATION_MODES,
  getFocusedWorkflow,
  isFocusedWorkflow,
  type FocusedWorkflowId,
  type WorkflowPresentationMode,
} from '../../resources/js/features/mobile/focused-workflows.ts'

/** The five families the registry must map, with their exact page identities. */
const EXPECTED_PAGES: Record<FocusedWorkflowId, string[]> = {
  pos: ['pos/SaleBill'],
  'purchase-bill': ['purchases/PurchaseBill'],
  'product-form': [
    'inventory/CreateProduct',
    'inventory/EditProduct',
    'Workspace/Catalog/Create',
    'Workspace/Catalog/Edit',
  ],
  'stock-transfer': ['warehouse/Transfers/Create'],
  returns: ['returns/ReturnPage'],
}

const EXPECTED_PHONE_MODE: Record<FocusedWorkflowId, WorkflowPresentationMode> = {
  pos: 'focused',
  'purchase-bill': 'focused',
  'product-form': 'progressive-form',
  'stock-transfer': 'focused',
  returns: 'focused',
}

function isPresentationMode(value: string): value is WorkflowPresentationMode {
  return (WORKFLOW_PRESENTATION_MODES as readonly string[]).includes(value)
}

test('all five workflow families are present', () => {
  const ids = FOCUSED_WORKFLOWS.map((workflow) => workflow.id).sort()
  assert.deepEqual(ids, Object.keys(EXPECTED_PAGES).sort())
})

test('workflow ids are unique', () => {
  const ids = FOCUSED_WORKFLOWS.map((workflow) => workflow.id)
  assert.equal(new Set(ids).size, ids.length)
})

test('page component mappings are unique across workflows', () => {
  const seen = new Map<string, FocusedWorkflowId>()
  for (const workflow of FOCUSED_WORKFLOWS) {
    for (const pageComponent of workflow.pageComponents) {
      assert.equal(seen.has(pageComponent), false, `${pageComponent} is mapped twice`)
      seen.set(pageComponent, workflow.id)
    }
  }
})

test('route names are unique across workflows', () => {
  const names = FOCUSED_WORKFLOWS.flatMap((workflow) => workflow.routeNames)
  assert.equal(new Set(names).size, names.length)
})

test('required configuration fields are present and valid', () => {
  assert.ok(FOCUSED_WORKFLOW_FAMILIES.length > 0)
  assert.ok(WORKFLOW_PRESENTATION_MODES.length > 0)

  for (const workflow of FOCUSED_WORKFLOWS) {
    assert.ok(workflow.id.length > 0)
    assert.ok(
      (FOCUSED_WORKFLOW_FAMILIES as readonly string[]).includes(workflow.family),
      `invalid family on ${workflow.id}`,
    )
    assert.ok(workflow.pageComponents.length > 0)
    assert.ok(workflow.routeNames.length > 0)
    assert.ok(isPresentationMode(workflow.presentation.desktop))
    assert.ok(isPresentationMode(workflow.presentation.phone))
    if (workflow.presentation.tablet !== undefined) {
      assert.ok(isPresentationMode(workflow.presentation.tablet))
    }
  }
})

test('each target page resolves to its exact workflow', () => {
  for (const [id, pages] of Object.entries(EXPECTED_PAGES) as [FocusedWorkflowId, string[]][]) {
    for (const pageComponent of pages) {
      const workflow = getFocusedWorkflow(pageComponent)
      assert.equal(workflow?.id, id, `${pageComponent} should resolve to ${id}`)
    }
  }
})

test('unknown page components return null', () => {
  for (const pageComponent of [
    '',
    'pos',
    'pos/SaleBill2',
    'pos/salebill',
    'POS/SaleBill',
    'inventory/ProductList',
    'inventory/ProductDetails',
    'inventory/ProductForm',
    'sales/SalesList',
    'sales/SaleDetail',
    'sales/SalePrint',
    'purchases/PurchasesList',
    'purchases/PurchaseDetail',
    'purchases/PurchasePrint',
    'warehouse/Transfers/Index',
    'warehouse/Transfers/Show',
    'returns/SaleReturnDetail',
    'returns/PurchaseReturnDetail',
    'returns/ReturnPrint',
    'reports/StockPrint',
    'dashboard/Dashboard',
  ]) {
    assert.equal(getFocusedWorkflow(pageComponent), null, `${pageComponent} must not be classified`)
  }
})

test('similar page names do not produce accidental matches', () => {
  for (const pageComponent of [
    'pos/SaleBill/Extra',
    'inventory/CreateProductX',
    'Workspace/Catalog/CreateX',
    'returns/ReturnPage2',
    ' warehouse/Transfers/Create',
    'warehouse/Transfers/Create ',
  ]) {
    assert.equal(getFocusedWorkflow(pageComponent), null)
  }
})

test('matching is case-sensitive and exact', () => {
  assert.equal(getFocusedWorkflow('pos/SaleBill')?.id, 'pos')
  assert.equal(getFocusedWorkflow('POS/SaleBill'), null)
  assert.equal(getFocusedWorkflow('workspace/catalog/Create'), null)
  assert.equal(getFocusedWorkflow('Workspace/Catalog/Create')?.id, 'product-form')
})

test('desktop presentation is preserved for every workflow', () => {
  for (const workflow of FOCUSED_WORKFLOWS) {
    assert.equal(workflow.presentation.desktop, 'standard', `${workflow.id} must keep desktop unchanged`)
  }
})

test('phone presentation is explicit and progressive forms are identified', () => {
  for (const workflow of FOCUSED_WORKFLOWS) {
    assert.equal(workflow.presentation.phone, EXPECTED_PHONE_MODE[workflow.id])
  }
  assert.equal(getFocusedWorkflow('inventory/CreateProduct')?.presentation.phone, 'progressive-form')
  assert.equal(getFocusedWorkflow('pos/SaleBill')?.presentation.phone, 'focused')
})

test('no speculative tablet presentation is configured', () => {
  for (const workflow of FOCUSED_WORKFLOWS) {
    assert.equal(workflow.presentation.tablet, undefined)
  }
})

test('BottomNav hiding is an explicit per-workflow policy', () => {
  const policy = Object.fromEntries(
    FOCUSED_WORKFLOWS.map((workflow) => [workflow.id, workflow.hideBottomNav]),
  )
  assert.deepEqual(policy, {
    pos: true,
    'purchase-bill': false, // no in-app exit yet: keep the nav until M4
    'product-form': false, // no in-app exit yet: keep the nav until M2
    'stock-transfer': true,
    returns: true,
  })
})

test('only POS owns the bottom inset', () => {
  for (const workflow of FOCUSED_WORKFLOWS) {
    assert.equal(
      workflow.ownsBottomInset === true,
      workflow.id === 'pos',
      `${workflow.id} bottom-inset ownership`,
    )
  }
})

test('isFocusedWorkflow agrees with getFocusedWorkflow', () => {
  for (const pages of Object.values(EXPECTED_PAGES)) {
    for (const pageComponent of pages) {
      assert.equal(isFocusedWorkflow(pageComponent), true)
    }
  }
  assert.equal(isFocusedWorkflow('sales/SalesList'), false)
  assert.equal(isFocusedWorkflow(''), false)
})
