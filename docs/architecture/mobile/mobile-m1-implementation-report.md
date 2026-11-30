# M1 — Mobile Foundations & Application Shell — Implementation Report

**Status:** Implemented and verified (with physical-device items outstanding).
**Branch:** `variation/clothing-erp`
**Original HEAD:** `2f276ab2611a55e43220b4fbc64ec0ba4e0003e9`
**Final HEAD:** `e290ab8975fc3997a944b7e14312b92903fe4e4f`
**Date:** 2026-11-30
**Scope:** M1 only. M2 and later were **not** implemented.

> **Git note.** During this task a commit (`e290ab8 "Add feature tests for warehouse operations and onboarding process"`) appeared on the branch that was **not created by this task**. It swept up the pre-existing dirty working tree. All eight M1 source files and the one test change remain **uncommitted** (`git status` shows them as ` M`), so none of this milestone's work was captured in that commit. No reset, stash, checkout or branch switch was performed at any point.

---

## 1. Implementation summary

M1 fixed the mobile **foundation**, not individual screens:

| Area | Before | After |
| --- | --- | --- |
| Viewport height | `h-screen` (100vh) — includes browser chrome | `.app-shell` uses `100dvh` with a `100vh` fallback |
| Safe areas | `safe-area-bottom` class **did not exist**; no `viewport-fit` | `viewport-fit=cover` + real `.pb-safe` / `.h-nav-safe` utilities driven by `env()` |
| Bottom nav | Under the home indicator; spacer did not grow | Nav pads by the inset; spacer height = nav + inset |
| Dialogs | No max-height, no scroll, centred → buttons off-screen | `max-h-[85dvh]` + `overflow-y-auto` on the shared primitive |
| Keyboard | No handling at all | One `visualViewport` listener publishing `--kb-inset` |
| POS mobile cart | `calc(100vh - 250px)` | `flex-1 min-h-0`; checkout moved to a fixed footer that lifts with the keyboard |
| Purchase bill | `calc(100vh - 250px)` | Same flex treatment |

Desktop was measured before and after and is unchanged.

---

## 2. Files changed by this task

| File | Change |
| --- | --- |
| `resources/views/app.blade.php` | `viewport-fit=cover` added to the viewport meta |
| `resources/css/app.css` | Added `--kb-inset`, `--safe-top`, `--safe-bottom`; `.app-shell` dvh/ vh; `.pb-safe`, `.pt-safe`, `.safe-area-bottom`, `.pb-nav-safe`, `.h-nav-safe` |
| `resources/js/layouts/AppLayout.tsx` | Removed `h-screen` (now `.app-shell`); added the centralized `visualViewport` keyboard effect |
| `resources/js/layouts/Sidebar.tsx` | `h-screen` → `h-full` (fills the shell instead of a second 100vh) |
| `resources/js/layouts/BottomNav.tsx` | `safe-area-bottom` → `pb-safe`; spacer `h-16` → `h-nav-safe` |
| `resources/js/components/ui/dialog.tsx` | `max-h` (dvh + vh fallback) and `overflow-y-auto overscroll-contain` |
| `resources/js/Pages/pos/SaleBill.tsx` | Mobile cart `calc(100vh-250px)` → flex; checkout extracted to a fixed footer with `--kb-inset` padding |
| `resources/js/Pages/purchases/PurchaseBill.tsx` | Identical treatment |
| `tests/Feature/Authorization/SensitiveDataVisibilityTest.php` | Updated a **stale** dashboard assertion (see §11) |

All other dirty files in the working tree are pre-existing and untouched.

---

## 3. Technical decisions

### 3.1 No `h-screen` blind replacement
Only three usages mattered and each was inspected in its parent/child context:

- **`.app-shell`** — the root flex container. Converted to `dvh` with a `vh` fallback.
- **`Sidebar`** — a flex child of the shell. A second `100vh` there would overflow by the header height on mobile; converted to `h-full`.
- **Auth pages / detail pages (`min-h-screen`)** — these are *content* pages that legitimately scroll inside `main`. Left untouched.

### 3.2 Safe-area utilities in CSS, not a Tailwind plugin
The brief forbids adding a plugin for this. Utilities live in `@layer base` in `app.css` and consume `env(safe-area-inset-*, 0px)` through the `--safe-*` variables.

### 3.3 `border-box` gotcha found during verification
The first spacer implementation used `h-16 pb-safe`. With `box-sizing: border-box`, padding is absorbed *inside* the 64px height, so a 34px inset produced a 64px spacer for a 99px nav — content would still be hidden. Replaced with `.h-nav-safe { height: calc(4rem + var(--safe-bottom)) }`. Verified: nav 99px, spacer 98px.

---

## 4. Viewport strategy

```css
.app-shell {
  height: 100vh;    /* fallback: older Android WebViews */
  height: 100dvh;   /* tracks the visible area while chrome collapses */
}
```

`main` keeps its existing `flex-1 overflow-y-auto` — the flex-based scrolling architecture was preserved, not replaced. No new nested scroll containers were introduced.

Verified at 390×844 and 360×640: `.app-shell` height equals `innerHeight` exactly in both cases.

---

## 5. Safe-area implementation

- `viewport-fit=cover` in `app.blade.php` — without it every `env()` inset is 0.
- `--safe-top` / `--safe-bottom` default to `env(safe-area-inset-*, 0px)`.
- `.pb-safe` on the fixed nav; `.h-nav-safe` on the spacer.
- **Mechanism verified by injection**: setting `--safe-bottom: 34px` made the nav's padding-bottom 34px and grew the spacer to 98px (from 64px).
- `env()` itself resolves to `0px` in desktop browser emulation. Actual iOS values are **unverified** (§13).

---

## 6. Keyboard handling

One effect in `AppLayout`, guarded and cleaned up:

```
inset = max(0, window.innerHeight - visualViewport.height - visualViewport.offsetTop)
--kb-inset = inset > 80 ? inset : 0
```

- Listens to `visualViewport` `resize` + `scroll`, throttled with `requestAnimationFrame`.
- Falls back to `0px` when `visualViewport` is unavailable (older WebViews).
- Listener removed and the variable reset on unmount.
- The `> 80px` threshold prevents browser-toolbar animation and pinch-zoom from triggering layout changes — this is the "conservative" requirement.
- Desktop untouched: `innerHeight - vv.height` is 0, so the variable stays `0px` (verified: `kbInset: "0px"` at 1440×900).

Consumed only by the two POS/purchase checkout footers:
`paddingBottom: calc(0.75rem + var(--kb-inset))`.

**Verified behaviourally** by injecting `--kb-inset: 300px`: the checkout button moved from 830 → 530 and the cart list shrank from 659 → 269px. **Emulation cannot prove real keyboard behaviour** — see §13.

---

## 7. Dialog changes

Single additive change to `DialogContent`:

```
max-h-[calc(100vh-2rem)] max-h-[85dvh] overflow-y-auto overscroll-contain
```

No structural change, no API change, no per-call-site edits. All 20+ call sites inherit it.

**Measured at 390×844:**

| Check | Result |
| --- | --- |
| Computed `max-height` | `717.4px` (85dvh) |
| `overflow-y` | `auto` |
| Natural delete dialog | 430px tall, top 207 / bottom 637 — fully on-screen |
| Actions reachable | Cancel + Delete Sale at 441–473px ✅ |
| Forced 1630px of content | Capped at 717px, `canScroll: true`, top 63 / bottom 781 ✅ |

---

## 8. POS and purchase layout changes

**Before:** `<div style={{height:'calc(100vh - 250px)', overflowY:'auto'}}>` — the checkout button lived *inside* the scroller, so it could scroll out of reach, and the fixed height broke with toolbars/keyboard.

**After:**
- Scrolling list: `flex-1 min-h-0 overflow-y-auto sm:hidden`
- Checkout: a sibling `shrink-0` footer outside the scroller, padded by `--kb-inset`

Verified at 390×844:
- `legacyCalcCount: 0` on both pages
- POS root fills the 788px main area exactly
- Checkout visible at bottom 830 ≤ 844
- No horizontal overflow
- `BottomNav` correctly absent on POS

Business logic, `MobileCartList`, `MobilePaymentDrawer`, and `checkout_idempotency_key` are untouched. No discount/hold/confirm features added (that is M3).

---

## 9. Testing executed

| Command | Result |
| --- | --- |
| `php artisan test` | **734 passed, 5 failed** — exactly the documented baseline |
| `npx tsc --noEmit` | exit 0 |
| `npm run build` | success (4.08s) |
| `git diff --check` | exit 0 |

Browser checks (agent-browser, headless Chrome):
- 1440×900 desktop metrics before vs after — identical
- 390×844 and 360×640 — no horizontal overflow, shell height == innerHeight
- Dialog cap/scroll/action-reachability
- POS + purchase bill flex layout
- Safe-area and keyboard mechanisms via CSS-variable injection

---

## 10. Desktop regression findings

| Metric | Before | After |
| --- | --- | --- |
| Shell | 1440×900 | 1440×900 |
| Main | 1184×844 @ top 56 | 1184×844 @ top 56 |
| Header | 1184×56 | 1184×56 |
| Sidebar | 256×900 | 256×900 |
| Document overflow | none | none |
| POS root | 1184×844 | 1184×844 |
| `--kb-inset` | n/a | `0px` |

**No desktop changes detected.** Baselines were captured to `scratchpad/baseline/desktop-{dashboard,pos,sales,inventory,purchases,reports}.png` before any edit.

---

## 11. One test updated (not weakened)

`SensitiveDataVisibilityTest::test_salesman_dashboard_excludes_company_financials` asserted `financial` and `profit` props. Those props were **removed by the approved dashboard redesign** in the previous task, so the test was already stale — it was failing for a reason unrelated to M1.

Updated to the current contract: `inventory` null, `receivables` null, `paymentMix` empty, and the three `metrics` assertions unchanged. The security intent (a salesman must not receive company financials) is preserved and still asserted.

---

## 12. Remaining risks

1. `dvh` on very old Android WebViews falls back to `vh` — behaviour there is the old (imperfect) behaviour, not worse.
2. Other pages that add their own `pb-24`/`pb-28` for the nav (`SaleDetail`, `PaymentsList`, `ContactDetail`) do not include the safe-area inset. Unchanged in M1; a candidate for M2.
3. `ReturnPage` relies on the nav spacer and has no `pb-*` of its own. It now benefits from `.h-nav-safe` but was not redesigned (out of scope).
4. The `> 80px` keyboard threshold is a heuristic; real keyboards on small phones could be misjudged. Needs device testing.
5. `--kb-inset` is only consumed by POS and purchase checkout in M1.

---

## 13. Physical-device tests still required

None of the following can be established by browser emulation; they are **unverified**:

1. `env(safe-area-inset-bottom)` returns a non-zero value on a notched iPhone and the nav clears the home indicator.
2. The keyboard actually covers a `fixed bottom-0` element as expected, and `--kb-inset` lifts the POS checkout into view on iOS Safari.
3. `100dvh` tracks the collapsing URL bar without layout jump on iOS 16/17.
4. Android WebView (older device) accepts `dvh` and `visualViewport`.
5. Dialog scrolling with the keyboard open (the reason textarea case).

---

## 14. Not implemented (confirmation)

M2–M7 were **not** started. Specifically, none of the following exist in this change:

`MobileBottomSheet`, `MobileActionSheet`, `MobileStickyActions`, `MobileFormField`, `MobileNumberInput`, `MobileEmptyState`, `MobileLoadingState`, `MobileListItem`, `MobilePageContainer`, `MobileSearch`, `MobileFilterSheet`, `MobileDataCard`, `MobilePullToRefresh`; no POS feature parity, held-sale resume, cart discount, checkout confirmation change, transfer/return workflow change, dashboard/product/sales redesign, PWA manifest, service worker, offline support, Capacitor, native projects, barcode scanning, new npm dependencies, Tailwind v4 migration, Radix/Base UI cleanup, database change, or backend business-logic change.
