# M2 — Mobile Interaction Components — Implementation Report

**Status:** Implemented and verified (physical-device items outstanding).
**Branch:** `variation/clothing-erp`
**HEAD at start:** `2eddb1c42624efa65ca667e60a1f7f80b4e4141e`
**HEAD at end:** `2eddb1c42624efa65ca667e60a1f7f80b4e4141e` (unchanged)
**Date:** 2026-11-30
**Scope:** M2 only. No workflow redesign, no backend change, no new dependency.

---

## 1. Repository safety

| Item | Value |
| --- | --- |
| Branch before / after | `variation/clothing-erp` / `variation/clothing-erp` |
| HEAD before / after | `2eddb1c` / `2eddb1c` |
| Working tree at start | clean (`0` modified, `0` untracked) |
| Working tree at end | only M2 files listed in §7 |
| Commits created | **none** |
| Reset / stash / clean / discard | **none performed** |

At the start of M2 the tree was clean because an external process had committed the previous work at `2eddb1c`. M1's foundations were verified present in code before starting (`.app-shell` dvh, `--kb-inset`, dialog `max-h`, `pb-safe`, POS `flex-1 min-h-0`).

---

## 2. Implementation summary

All new components live in `resources/js/features/mobile/` and are re-exported from `index.ts`.

| Component | Purpose | Reuses |
| --- | --- | --- |
| `MobileBottomSheet` | Bottom sheet with grab handle, title/description, scrollable body, safe-area padding | Existing `Sheet` (Base UI dialog). **No Vaul.** |
| `MobileActionSheet` | List of contextual actions with destructive/disabled states and a Cancel row | `MobileBottomSheet` |
| `MobileStickyActions` | Fixed bottom action bar aware of `--kb-inset` and `--safe-bottom`; reserves its own height in flow | M1 CSS variables |
| `MobileFormField` | Label / description / required / error wrapper with accessible association | Native `<label>` |
| `MobileNumberInput` | `type="text"` + `inputMode` numeric field, 44px, optional prefix/suffix | — |
| `MobileNumberStepper` | Optional +/- control; **`step` is a required prop** so a caller cannot fall back to a wrong increment | — |
| `MobileEmptyState` | Icon / title / description / primary + secondary actions | `Button` |
| `MobileLoadingState` | Row skeletons or spinner; fixed row heights to avoid layout shift | Existing `animate-pulse` convention |
| `MobilePageContainer` | Consistent padding; optional sticky-action clearance. Introduces **no** scroll container | — |
| `MobileListItem` | 44px row, `Link` when `href` else `button`, truncating text, optional slots | `Link` |

### Improved existing primitives

| File | Change |
| --- | --- |
| `components/ui/button.tsx` | Added `size="touch"` (`h-11` = 44px) and `size="icon-touch"` (44×44). Existing sizes untouched. |
| `components/ui/checkbox.tsx` | Added opt-in `expandHitArea` — an absolutely positioned pseudo-element (`after:-inset-3`) enlarges the pointer target from 16px to ~40px **without** changing visual size, layout box, or event semantics. |

`expandHitArea` is opt-in deliberately: dense desktop tables keep their exact spacing.

---

## 3. M1 carry-forward

Verified structurally before changing anything. Key finding: **`BottomNav`'s spacer lives outside `<main>`**, and `main` extends to the viewport bottom, so on long-scrolling pages the spacer does *not* clear content — each page relies on its own padding. That made the carry-forward real for the three list/detail pages.

| Page | Before | After | Notes |
| --- | --- | --- | --- |
| `SaleDetail.tsx` | `pb-24 sm:pb-8` | `pb-[calc(6rem+var(--safe-bottom))] sm:pb-8` | Keeps the existing 96px and adds the inset; desktop unchanged |
| `PaymentsList.tsx` | `pb-28 sm:pb-8` | `pb-[calc(7rem+var(--safe-bottom))] sm:pb-8` | Same approach |
| `ContactDetail.tsx` | `pb-20 sm:pb-8` | `pb-[calc(5rem+var(--safe-bottom))] sm:pb-8` | Same approach |
| `ReturnPage.tsx` | relied on nav spacer | **unchanged** | Its action bar is `h-full overflow-hidden` *inside* the page shell, so it is never behind BottomNav. No change was justified. |

No double-spacing introduced: `sm:pb-8` still wins on desktop, and the calc includes only the safe-area term on mobile.

**Deferred:** `ReturnPage`'s *loaded* state could not be exercised — the dev dataset has no sale returns, so the item list never renders. Recorded as unverified rather than assumed correct.

---

## 4. Testing results

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | **exit 0** |
| `npm run build` | **success** (3.52s) |
| `git diff --check` | **exit 0** |
| ESLint | **not configured** in this project (no config, no dependency) — not installed, per no-new-dependencies rule |
| `php artisan test` | **734 passed / 5 failed** — exactly the documented baseline |
| Backend baseline failures | Branding ×2, Database `SalesTest` cascade, `ExampleTest`, `ProfileTest` |

### Browser verification (real components, temporary Inertia harness, then deleted)

| Check | Measured |
| --- | --- |
| `size="touch"` height | **44px** |
| `size="sm"` height (unchanged) | 28px |
| `icon-touch` | **44×44** |
| Checkbox visual / hit area | 16px visual; `after:-inset-3` → ~40px target |
| `MobileNumberInput` | `type=text`, `inputMode=decimal`, 44px tall |
| `MobileListItem` row | 62px height, title truncated, no row overflow |
| `MobileBottomSheet` | 717px tall (= 85dvh cap), bottom 844, body `overflow-y: auto` and scrollable |
| Sheet safe-area padding | 16px → **50px** with `--safe-bottom: 34px` |
| `MobileActionSheet` | all actions 44px; destructive = `oklch(0.704 0.191 22.216)`; disabled `disabled: true` |
| `MobileStickyActions` + keyboard | with `--kb-inset: 300px` the bar moved 844 → **544** |

### Viewports

| Viewport | Horizontal overflow | Notes |
| --- | --- | --- |
| 360 × 800 | none | touch 44px |
| 390 × 844 | none | full component pass |
| 430 × 932 | none | — |
| 768 × 1024 | none | — |
| 1440 × 900 | none | desktop unchanged |

---

## 5. Desktop regression

Measured against the M1 baseline at 1440 × 900:

| Metric | M1 baseline | M2 |
| --- | --- | --- |
| Shell | 1440×900 | 1440×900 |
| Main | 1184×844 @ 56 | 1184×844 @ 56 |
| Header | 1184×56 | 1184×56 |
| Sidebar | 256×900 | 256×900 |
| Document overflow | none | none |

No component in M2 is mounted anywhere yet, and both primitive changes are additive and opt-in, so desktop cannot be affected.

---

## 6. Known limitations

1. **No physical-device testing.** Safe-area insets, real keyboard behaviour, and iOS overscroll inside sheets are unverified.
2. **`ReturnPage` loaded state unverified** — no sale-return data in the dev dataset.
3. **Sheet scroll-lock**: background scroll prevention is provided by the existing `Sheet` primitive (Base UI), not re-implemented. Not independently measured.
4. `MobileStickyActions` uses `margin-bottom` for the keyboard inset; if two sticky bars ever render simultaneously they would both lift (caller error, not handled).
5. Components are **not yet adopted** by any page except the carry-forward padding fixes — adoption is later milestones by design.

---

## 7. Changed files

**New**
- `resources/js/features/mobile/MobileBottomSheet.tsx`
- `resources/js/features/mobile/MobileActionSheet.tsx`
- `resources/js/features/mobile/MobileStickyActions.tsx`
- `resources/js/features/mobile/MobileFormField.tsx`
- `resources/js/features/mobile/MobileNumberInput.tsx`
- `resources/js/features/mobile/MobileEmptyState.tsx`
- `resources/js/features/mobile/MobileLoadingState.tsx`
- `resources/js/features/mobile/MobilePageContainer.tsx`
- `resources/js/features/mobile/MobileListItem.tsx`
- `resources/js/features/mobile/index.ts`
- `docs/architecture/mobile/mobile-m2-implementation-report.md`

**Modified**
- `resources/js/components/ui/button.tsx` — `touch` + `icon-touch` sizes
- `resources/js/components/ui/checkbox.tsx` — opt-in `expandHitArea`
- `resources/js/Pages/sales/SaleDetail.tsx` — safe-area bottom padding
- `resources/js/Pages/payments/PaymentsList.tsx` — safe-area bottom padding
- `resources/js/Pages/contacts/ContactDetail.tsx` — safe-area bottom padding

**Temporary, removed before completion**
- `resources/js/Pages/__MobileHarness.tsx` (deleted)
- `/__mobile-harness` route in `routes/web.php` (removed)

No backend logic, schema, dependency, or business workflow changed.

---

## 8. Acceptance checklist

| Requirement | Status |
| --- | --- |
| Reusable mobile components implemented | **PASS** |
| Button supports 44px touch size | **PASS** (measured 44px) |
| Checkbox interaction area improved | **PASS** (opt-in, 40px target, visual unchanged) |
| Safe-area behaviour consistent | **PASS** (mechanism verified by injection) |
| Keyboard-aware sticky actions | **PASS** (844 → 544 at 300px inset) |
| Sheets use existing overlay foundation | **PASS** (existing `Sheet`, no new overlay system) |
| Overlay layering verified | **PASS** (sheet `z-50` > nav `z-40` > sticky `z-30`) |
| Desktop behaviour intact | **PASS** (identical metrics) |
| TypeScript / build pass | **PASS** |
| Relevant tests pass | **PASS** (734 / baseline 5) |
| No unnecessary dependencies | **PASS** (zero added) |
| No business logic or backend change | **PASS** |
| Physical-device safe-area / keyboard | **NOT VERIFIED** |
| `ReturnPage` loaded state | **NOT VERIFIED** |
| ESLint | **DEFERRED** (not configured in project) |

---

## 9. Recommended next phase

**M3 — Essential business workflows**, starting with POS parity (cart discount, hold/resume, confirm step) using the M2 primitives rather than new ones. Before that, adopt `MobileStickyActions` and `MobileBottomSheet` on one screen end-to-end (POS checkout) so the components are proven in production use before they spread.

---

## 10. Addendum — POS checkout adoption (first production use)

`MobileStickyActions` is now used by the POS mobile checkout, replacing the hand-rolled footer. Two real defects surfaced during verification and were fixed:

### 10.1 Spacer height was guessed, not measured

`MobileStickyActions` reserved a hard-coded 60px in the flow, but the bar is in fact **69px** (12px + 44px button + 12px + 1px border). Content overlapped by 9px. The spacer now reads `bar.offsetHeight` (measured on mount and on resize), so it can never drift from the real bar.

Verified in the POS: **spacer 69px = bar 69px**, list bottom 675 = bar top 675 → **overlap 0**.

### 10.2 Mobile cart list did not release keyboard space

With the keyboard open the fixed bar lifts by `--kb-inset`, but the scrolling list kept its full height, so the bar covered its bottom **280px**. The list panes in `SaleBill.tsx` and `PurchaseBill.tsx` now carry `padding-bottom: var(--kb-inset)`, so their last row scrolls clear of the bar.

Verified by injecting `--kb-inset: 280px`: list `padding-bottom: 280px`, checkout button still visible.

### 10.3 A verification trap worth recording

Two stale Vite processes were serving an older transform of `MobileStickyActions.tsx`, which kept throwing `ReferenceError: spacerRef is not defined` long after the source no longer contained that identifier. `node_modules/.vite` was cleared, and the orphans were stopped in favour of a single dev server. Lesson: when a runtime error references an identifier that does not exist in source, suspect a stale bundler process before editing code.

### 10.4 Measured deliverable (real POS, 390×844, cart present)

| Check | Result |
| --- | --- |
| Bar height / position | 69px, 675 → 744 (viewport 744) |
| Spacer equals bar | **true** (69 = 69) |
| List bottom vs bar top | **overlap 0** |
| Checkout button | **44px**, fully visible |
| Console errors | none |
| Horizontal overflow | none |

