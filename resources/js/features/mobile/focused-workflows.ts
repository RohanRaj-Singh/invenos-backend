/**
 * Focused-workflow registry.
 *
 * This module answers one question only: "is this Inertia page a focused
 * operational workflow, and if so, which one?" It does not classify devices
 * and it does not choose a layout.
 *
 * - Workflow identity: this registry, by exact Inertia page component name.
 * - Device environment: useDeviceProfile.
 * - Presentation selection: a future layout integration combines the two.
 *
 * Matching is an exact, case-sensitive Map lookup. There is deliberately no
 * URL matching, no substring matching and no fallback classification.
 */

export const FOCUSED_WORKFLOW_FAMILIES = [
  'pos',
  'purchasing',
  'catalog',
  'warehouse',
  'returns',
] as const

export type FocusedWorkflowFamily = (typeof FOCUSED_WORKFLOW_FAMILIES)[number]

export const WORKFLOW_PRESENTATION_MODES = [
  /** Current page inside the normal application shell. */
  'standard',
  /** Focused workflow: nav hidden, workflow header, persistent action bar. */
  'focused',
  /** Focused form with progressive sections rather than a wizard. */
  'progressive-form',
] as const

export type WorkflowPresentationMode = (typeof WORKFLOW_PRESENTATION_MODES)[number]

export interface WorkflowPresentation {
  /** Desktop keeps the existing productivity layout. */
  desktop: WorkflowPresentationMode
  /** Phone presentation for this workflow. */
  phone: WorkflowPresentationMode
  /**
   * Omitted when no tablet-specific presentation has been approved. A future
   * selector must then fall back to the desktop/standard presentation rather
   * than invent a phone layout for a tablet.
   */
  tablet?: WorkflowPresentationMode
}

export type FocusedWorkflowId =
  | 'pos'
  | 'purchase-bill'
  | 'product-form'
  | 'stock-transfer'
  | 'returns'

export interface FocusedWorkflow {
  readonly id: FocusedWorkflowId
  readonly family: FocusedWorkflowFamily
  /** Exact Inertia component identifiers from the server render calls. */
  readonly pageComponents: readonly string[]
  /** Informational only: route names are never used for identification. */
  readonly routeNames: readonly string[]
  /**
   * Whether the shell may hide BottomNav for this workflow today.
   *
   * Only workflows that already provide an in-app exit (back or cancel) enable
   * this. Purchase Bill and Product keep the nav until their workflow headers
   * land in M4/M2, so a phone user is never trapped.
   */
  readonly hideBottomNav: boolean
  /**
   * True when the workflow already renders its own fixed bottom surface that
   * pays the safe-area inset (e.g. POS's MobileActionBar). The shell then does
   * not reserve it again. Defaults to false: in-flow pages still need the
   * home-indicator inset even with BottomNav hidden.
   */
  readonly ownsBottomInset?: boolean
  readonly presentation: WorkflowPresentation
}

export const FOCUSED_WORKFLOWS: readonly FocusedWorkflow[] = [
  {
    id: 'pos',
    family: 'pos',
    pageComponents: ['pos/SaleBill'],
    routeNames: ['sales.pos'],
    hideBottomNav: true,
    ownsBottomInset: true,
    presentation: { desktop: 'standard', phone: 'focused' },
  },
  {
    id: 'purchase-bill',
    family: 'purchasing',
    pageComponents: ['purchases/PurchaseBill'],
    routeNames: ['purchases.create'],
    hideBottomNav: false,
    presentation: { desktop: 'standard', phone: 'focused' },
  },
  {
    id: 'product-form',
    family: 'catalog',
    // Catalog create/edit are separate Inertia pages that re-export the
    // inventory form, so they are the same workflow with different identities.
    pageComponents: [
      'inventory/CreateProduct',
      'inventory/EditProduct',
      'Workspace/Catalog/Create',
      'Workspace/Catalog/Edit',
    ],
    routeNames: [
      'inventory.create',
      'inventory.edit',
      'workspace.catalog.products.create',
      'workspace.catalog.products.edit',
    ],
    hideBottomNav: false,
    presentation: { desktop: 'standard', phone: 'progressive-form' },
  },
  {
    id: 'stock-transfer',
    family: 'warehouse',
    pageComponents: ['warehouse/Transfers/Create'],
    routeNames: ['transfers.create'],
    hideBottomNav: true,
    presentation: { desktop: 'standard', phone: 'focused' },
  },
  {
    id: 'returns',
    family: 'returns',
    // One page serves both return families; the return type is page data.
    pageComponents: ['returns/ReturnPage'],
    routeNames: ['returns.sale.create', 'returns.purchase.create'],
    hideBottomNav: true,
    presentation: { desktop: 'standard', phone: 'focused' },
  },
]

const WORKFLOW_BY_PAGE_COMPONENT: ReadonlyMap<string, FocusedWorkflow> = new Map(
  FOCUSED_WORKFLOWS.flatMap((workflow) =>
    workflow.pageComponents.map((pageComponent) => [pageComponent, workflow] as const),
  ),
)

/**
 * Resolve an Inertia page component to its workflow.
 *
 * Returns null for every page that is not explicitly registered. List, detail,
 * print and report pages are intentionally absent.
 */
export function getFocusedWorkflow(pageComponent: string): FocusedWorkflow | null {
  return WORKFLOW_BY_PAGE_COMPONENT.get(pageComponent) ?? null
}

export function isFocusedWorkflow(pageComponent: string): boolean {
  return getFocusedWorkflow(pageComponent) !== null
}
