# Invenos — Mobile Application Architecture

**Status:** Proposal. Not implemented.
**Principle:** one routing system, one business-logic layer, one permission model. Mobile changes *presentation only*.

---

## 1. Architectural stance

Invenos is a modular monolith: Laravel renders Inertia responses, React renders pages, and every mutation goes through existing controllers/services/policies. The mobile work must therefore be:

```
Laravel controllers + services  (UNCHANGED — no mobile endpoints)
        │  Inertia props (UNCHANGED shape)
        ▼
React page  ──►  presentational shell + components  (CHANGED)
        │
        └──► existing hooks: useAuth, useCompanyContext, router.visit  (UNCHANGED)
```

**Explicitly forbidden by this architecture:**
- A `/m/*` route namespace or separate mobile controllers.
- Device detection on the server.
- Client-side re-implementation of stock/price/permission rules.
- Separate "mobile" versions of transactional flows.

**Allowed:** different *composition* of the same data behind a breakpoint, and additional client-side affordances (sheets, sticky bars, larger targets).

---

## 2. Layout separation

### 2.1 Current
`app.tsx` assigns a layout per page name:
- `PRINT_PAGES` → no layout at all (`app.tsx:17-25`).
- `Workspace/`, `Organization/`, `Platform/`, `settings/`, `utilities/` → `WorkspaceLayout`.
- everything else → `AppLayout`.

`AppLayout` renders: desktop sidebar (`hidden md:block`), mobile drawer sidebar, `Header`, `<main>`, `BottomNav`.

### 2.2 Proposed
Keep the same two-layout split. **Do not create a third layout.** Instead, make `AppLayout` mobile-correct:

1. **Viewport correctness** — replace `h-screen` with dynamic viewport units so the shell matches the visible area:
   - `.app-shell { height: 100dvh }` with a `100vh` fallback for older browsers.
   - `<main>` keeps `flex-1 overflow-y-auto` — this is already right; it only fails because the parent is the wrong height.
2. **Safe areas** — add `viewport-fit=cover` to `app.blade.php:5`, then define real utilities in `app.css`:
   ```
   .pb-safe { padding-bottom: env(safe-area-inset-bottom) }
   .pt-safe { padding-top: env(safe-area-inset-top) }
   .bottom-safe { bottom: env(safe-area-inset-bottom) }
   ```
   Apply to `BottomNav`, the sticky action bars, and any `fixed bottom-0` surface.
3. **Keyboard** — a single `visualViewport` effect in `AppLayout` that sets a `--kb-inset` custom property when the keyboard opens, consumed by sticky footers. No per-page listeners.

These three changes are **shell-level and apply to every screen**, which is why they are M1.

---

## 3. Mobile shell composition

```
┌─ MobileHeader (h-14, sticky, safe-area top) ─────────────┐
│ menu · title/context · notifications · user             │
└──────────────────────────────────────────────────────────┘
┌─ page content (flex-1, overflow-y-auto) ─────────────────┐
│  MobilePageContainer: px-4, pb = nav + safe-area          │
└──────────────────────────────────────────────────────────┘
┌─ MobileBottomNav (fixed, safe-area bottom) ──────────────┐
│ Home · Inventory/Sales · [POS] · Sales · More            │
└──────────────────────────────────────────────────────────┘
```

### 3.1 Header
Reuse `Header.tsx`. On `<md` today it shows 6 controls. Reduce to: menu (drawer), company name + switcher, notifications, user. Move quick actions into the existing `+` popover (already implemented) or into the `More` sheet.

**Do not** create a second header component. Add mobile-only props/branches.

### 3.2 Bottom navigation — business-type aware (already supported)

`registry.ts` already provides `visibleNavigation(items, auth)` with `businessType`, `capability` and `permission` gates, and `mobileNavigation` already exists. Warehouse vs Retail nav therefore needs **data changes, not code changes**:

| | Retail mobile nav | Warehouse mobile nav |
| --- | --- | --- |
| Items | Home, Inventory, POS (prominent), Sales, More | Home, Inventory, Transfers (prominent), Purchases, More |

Concretely: add `businessTypes: ['warehouse']` variants in `registry.ts` entries and rely on the existing predicate. This satisfies "must not receive identical navigation" without a new mechanism.

### 3.3 Company switcher
Already in `Header` (`CompanySwitcher compact`). On mobile it should open as a bottom sheet listing companies with business type — reuse the component, switch its popover to `SheetContent side="bottom"` below `md`.

### 3.4 POS hides the nav
`BottomNav.tsx` already returns `null` on `/sales/pos`. Preserve. POS supplies its own bottom action bar.

---

## 4. Component architecture

Two tiers, deliberately small.

### Tier 1 — primitives (shared, presentation-only)

| Component | Reuse? | Responsibility | API sketch |
| --- | --- | --- | --- |
| `MobileBottomSheet` | **Wrap existing `Sheet`** | Bottom-anchored sheet with grab handle + safe-area padding | `<MobileBottomSheet open onOpenChange title>{children}</MobileBottomSheet>` |
| `MobileActionSheet` | Compose `MobileBottomSheet` | List of actions, 44px rows, cancel button | `<MobileActionSheet actions={[{label,icon,onClick,destructive}]}/>` |
| `MobileStickyActions` | New (small) | Pinned footer above nav + keyboard inset | `<MobileStickyActions>{buttons}</MobileStickyActions>` |
| `MobileFormField` | New (small) | Label + control + error, 44px control slot | `<MobileFormField label error htmlFor>{child}</MobileFormField>` |
| `MobileNumberInput` | New (small) | Numeric keypad, decimal handling, no zoom | `<MobileNumberInput inputMode="decimal" step …/>` |
| `MobileEmptyState` | New (tiny) | Icon + title + hint, consistent across screens | `<MobileEmptyState icon title hint action/>` |
| `MobileLoadingState` | New (tiny) | Skeleton rows | `<MobileLoadingState rows={5}/>` |

### Tier 2 — layout helpers (shared)

| Component | Reuse? | Responsibility |
| --- | --- | --- |
| `MobilePageContainer` | New (tiny) | Consistent padding + nav-safe bottom padding + optional sticky header |
| `MobileHeader` | **Extend `Header`** | Do not fork; add mobile branches |
| `MobileListItem` | New | 44px+ row: leading slot, title/subtitle, trailing slot, chevron |
| `MobileDataCard` | **Reuse existing card pattern** | `ProductCardView`/`SalesList` mobile cards already establish it; extract only if a third screen needs it |

### Explicitly NOT building

| Component | Why not |
| --- | --- |
| `MobileBottomNav` (new) | `BottomNav.tsx` exists and works; extend it |
| `MobileSearch` | Plain `<input>` with `type="search"`/`inputMode` is sufficient; existing search bars are already fine |
| `MobileFilterSheet` (as a component) | Filters are page-specific; provide the **sheet wrapper** and let each page compose its own controls. A generic filter engine would duplicate query-param logic that already works |
| `MobilePullToRefresh` | Not needed until there is a refresh semantic worth having (screens already re-query on navigation). Defer to M4 with PWA |
| Any mobile-specific business component (cart line, payment row) | **Duplicate domain logic risk** — see §5 |

### Where an existing mobile component is the right answer

| Need | Existing component |
| --- | --- |
| Bottom drawer | `components/ui/sheet.tsx` |
| Mobile cart rows | `features/billing/MobileCartList.tsx` |
| Mobile payment sheet | `features/billing/MobilePaymentDrawer.tsx` |
| Mobile product list | `Pages/inventory/components/ProductCardView.tsx` |
| Mobile sales list | `Pages/sales/SalesList.tsx` mobile branch |
| Mobile contact list | `Pages/contacts/ContactsList.tsx` mobile branch |
| Mobile return items | `Pages/returns/ReturnPage.tsx` mobile branch |
| Touch checkbox | `components/ui/checkbox.tsx` (needs a hit-area wrapper, not a new component) |

---

## 5. Preserving business rules

Rules the mobile layer must not break, and where they live:

| Rule | Source of truth | Mobile must |
| --- | --- | --- |
| Permissions | `useAuth().can/canModule`, backend middleware | hide/disable UI only; never assume hiding is security |
| Capabilities | `companyCapabilities` (**not** `PageProps.capabilities`, which is permission strings) | gate nav and optional sections |
| Company isolation | `BelongsToCompany` global scope (fails closed) | never pass raw ids across companies |
| Stock & pricing | `InventoryService`, `CompanyStockService`, `CostResolver` | display only; never compute totals client-side |
| Unit increments | `domain/products/unit-stepping.ts` | **currently violated** by `MobileCartList` (`±1` only) — fix by passing the existing `qtyStep` |
| Idempotent checkout | `checkout_idempotency_key` in `SaleBill.tsx` | preserve on mobile; the mobile drawer submits directly today |
| Transfer confirmation | `TransferController::confirm` | add a confirm dialog + processing guard; do not change the endpoint |
| Audit | `RecordLifecycleService` | untouched |

---

## 6. Route and data strategy

- **No new routes.** Every mobile surface calls the same URL as desktop.
- **No new props.** Where a mobile layout needs a field the desktop does not (e.g. `base_unit_name`), it is already sent or must be added to the *existing* payload — not a parallel one.
- **No device-conditional backend.** Breakpoints are CSS.

---

## 7. Risk register (architecture-level)

| Risk | Severity | Mitigation |
| --- | --- | --- |
| Two layouts drift | Medium | Only extend `AppLayout`; no parallel shell |
| `dvh` support on older Android WebView | Low | Keep a `vh` fallback via `@supports` |
| Keyboard inset heuristics differ per platform | Medium | `visualViewport` + tolerance; verify on device (M1 acceptance) |
| Extracting `MobileDataCard` too early | Low | Only extract when a third screen needs it; current screens keep their own cards |
| Bottom sheets + fixed nav stacking | Medium | Single z-index scale documented in M2 |
| PWA caching leaking ERP data on shared devices | **High** | No service worker in M4; documented in dependency assessment |
| Capacitor cookie/session divergence | **High** | Deferred to M5 with explicit verification gate |
