# Invenos — Mobile Implementation Roadmap

**Status:** Proposal. Not scheduled, not implemented.
**Sequencing rule:** foundations before screens. Fixing the shell and the dialog primitive repairs most screens for free before any screen-specific work begins.

---

## M1 — Mobile foundations and application shell

**Goal:** the app is *correct* on a phone: right height, right insets, keyboard-safe, dialogs usable.

### Areas to modify
| File | Change |
| --- | --- |
| `resources/views/app.blade.php:5` | `content="width=device-width, initial-scale=1, viewport-fit=cover"` |
| `resources/css/app.css` | Add `.pb-safe`/`.pt-safe`, `@supports` `100dvh` fallback for `.app-shell`, documented `--kb-inset` |
| `layouts/AppLayout.tsx:34` | `h-screen` → dynamic viewport; add `visualViewport` effect setting `--kb-inset` |
| `layouts/Sidebar.tsx:107` | `h-screen` → `h-full` inside the shell |
| `components/ui/dialog.tsx:56` | Add `max-h-[85dvh] overflow-y-auto` |
| `layouts/BottomNav.tsx:69` | `safe-area-bottom` becomes a real utility |
| `Pages/components/SettingsComponents.tsx:40` | Replace `calc(100vh - 57px)` with flex |
| `Pages/pos/SaleBill.tsx:1194`, `Pages/purchases/PurchaseBill.tsx:721` | `calc(100vh - 250px)` → `flex-1 min-h-0` |

### Reuse
`Sheet` primitive, existing `app.css` structure, existing `AppLayout` composition.

### New files
None required. (`.commandcode` style guide: prefer editing existing files.)

### Dependencies
**None.**

### Not required
Vaul, `vite-plugin-pwa`, Workbox, Capacitor.

### Risks
- `dvh` on older Android WebView → keep `vh` fallback with `@supports`.
- `visualViewport` inset heuristics vary; **must be verified on device**, not emulated.
- Changing `AppLayout` height affects every page → full desktop regression run required.

### Testing
- Desktop: 1440px screenshots of dashboard, POS, sales list, product list, reports — must be pixel-comparable to before.
- Mobile: 390×844 and 360×640 emulation for shell only; safe-area verified with a device simulator.
- Keyboard: focus a POS quantity input and confirm the submit is visible.
- `npx tsc --noEmit`, `npm run build`, `php artisan test` (baseline: 5 known failures).

### Acceptance criteria
1. No page has content hidden behind browser chrome at 100% zoom.
2. Bottom nav clears the home indicator on a notched device.
3. Every dialog taller than the viewport scrolls, with its action buttons reachable.
4. POS checkout button remains visible with the keyboard open.
5. Zero intentional visual change at desktop widths.

---

## M2 — Reusable mobile component system

**Goal:** one vocabulary for mobile surfaces, so later screens are assembly rather than invention.

### Areas to modify
- `components/ui/button.tsx` — add `size="touch"` (`h-11`).
- `components/ui/checkbox.tsx` — add a hit-area wrapper (`min-h-11 min-w-11` clickable region).
- `features/mobile/` (new directory) for the shared primitives.

### New files
```
resources/js/features/mobile/
  MobileBottomSheet.tsx     (wraps existing Sheet)
  MobileActionSheet.tsx
  MobileStickyActions.tsx
  MobileFormField.tsx
  MobileNumberInput.tsx
  MobileEmptyState.tsx
  MobileLoadingState.tsx
  MobilePageContainer.tsx
  MobileListItem.tsx
  index.ts
```

### Reuse
`Sheet`, `Button`, `Checkbox`, existing card patterns. `MobileDataCard` is **not** created — current per-screen cards remain and are only extracted if a third consumer appears.

### Dependencies
**None.**

### Risks
- Premature abstraction: keep each primitive < ~80 lines and single-purpose.
- z-index collisions between sheet, sticky bar and bottom nav → define one scale (`nav 40 / sheet 50 / toast 60`).

### Testing
- A throwaway review page rendering every primitive at 390px (deleted before merge).
- Keyboard-open behaviour for `MobileStickyActions` and `MobileNumberInput`.
- TypeScript strict build.

### Acceptance criteria
1. `ModalBottomSheet` replaces Vaul's role using only the existing `Sheet`.
2. Every primitive has a 44px minimum interactive target.
3. No primitive contains business logic or data fetching.
4. Existing desktop components untouched.

---

## M3 — Essential business workflows

**Priority order (as requested): POS → dashboard → products → sales → inventory**, then warehouse/returns.

### M3.1 POS (`SaleBill.tsx`) — Class D
- Mobile parity: cart discount, hold **and resume**, clear cart, confirm step.
- Unit-aware steppers (pass the existing `qtyStep`, honour `getIncrementForUnit`).
- Sticky checkout bar with keyboard inset; undo on remove; empty state.
- Keep `checkout_idempotency_key` behaviour identical.

### M3.2 Dashboard — Class A
- 44px `DateRangeControl`; remove unnecessary `min-w` on 2-column tables.

### M3.3 Products — Class A/B
- Pagination wraps; sticky action bar on details; `AdjustStockDialog` becomes a sheet.

### M3.4 Sales — Class A/B
- Row targets to 44px; sticky action bar on detail; delete-reason sheet.

### M3.5 Inventory & warehouse — Class A/B
- Transfers **receive**: confirmation dialog + processing guard; replace `window.prompt` with a reason sheet.
- Transfers **dispatch**: card-per-line mobile editor with sticky total.
- Adjustments/reports: sticky first column or card view.

### M3.6 Returns — Class C
- Full-row tap to select; 44px expand; sticky submit.

### Reuse
All existing controllers, services, policies, `useAuth`, `useCompanyContext`, `useRowSelection`, `lib/share-invoice`.

### Dependencies
**None.**

### Risks
- POS is the highest-traffic screen; regressions are expensive → change behind a mobile-only branch.
- Held-sale resume needs a persisted read path — currently the write exists (`sessionStorage`) but nothing reads it. **Requires a small addition**, not a new system.
- Mobile checkout currently skips confirmation; adding it changes cashier flow — needs product sign-off.

### Testing
- POS: add items, custom-unit increments, discount, hold/resume, partial payment, confirm, receipt share.
- Returns: 1 and 5 items, verify selection + submit with keyboard.
- Transfers: confirm once; verify double-tap is blocked; verify reason recorded.
- Company switch mid-session resets state correctly.
- Empty datasets on every touched screen.

### Acceptance criteria
1. A cashier can complete a sale, a discount and a hold entirely on a phone.
2. No transactional action requires a target < 44px.
3. No irreversible inventory action happens without confirmation.
4. Desktop POS behaviour is unchanged.

---

## M4 — PWA installation foundation

**Scope deliberately reduced.** Installability and standalone launch only.

### Areas to modify
- `resources/views/app.blade.php` — `<link rel="manifest">`, `theme-color`, `apple-mobile-web-app-*`.
- `public/` — `manifest.webmanifest`, icon set (192/512/maskable/apple-touch).

### New files
`public/manifest.webmanifest`, icons.

### Dependencies
**None.** `vite-plugin-pwa` is **rejected** — it does not support Vite 8, and a service worker is not required for installability.

### Not required
Workbox, offline caching, background sync.

### Risks
- **Data-leak risk** if a service worker caches authenticated ERP HTML on a shared shop tablet. This is why offline is excluded.
- iOS installs via Share → Add to Home Screen; `apple-touch-icon` is mandatory.

### Testing
- Install on Android Chrome and iOS Safari; launch standalone; verify the app fills the viewport and safe areas apply.
- Verify session persists across launches (cookie-based — **[assumed, needs device test]**).

### Acceptance criteria
1. Installable on both platforms with a correct icon and name.
2. Standalone launch shows no browser chrome and correct insets.
3. No cached authenticated data beyond the session cookie.

---

## M5 — Capacitor integration (conditional)

**Gate:** only if a validated requirement exists that the web cannot satisfy.

### Areas to modify
- `capacitor.config.ts` pointing `server.url` at the hosted app (Inertia cannot be statically exported).
- Native project scaffolding (`android/`, `ios/`).

### Dependencies
`@capacitor/core`, `@capacitor/android`, `@capacitor/ios`, `@capacitor/app`, `@capacitor/share`, `@capacitor/filesystem`.

### Risks (high)
- Cookie/session and CSRF behaviour in WKWebView is **unverified** and is the primary risk.
- PDF viewing/downloading differs from the browser (no download UI).
- App-store review overhead; release coupling.

### Testing
- Cold start, login, company switch, POS sale, PDF share, back-button handling.

### Acceptance criteria
- Not defined until the gate is passed. Do not start.

---

## M6 — Native device capabilities

Barcode scanning (POS/product lookup), camera for prescription images, native share. Depends on M5. Each capability requires an explicit business case.

---

## M7 — Visual refinement

Typography, spacing rhythm, transitions, empty-state illustration, dark-mode polish. Explicitly last: cosmetic work on an incorrect shell is wasted.

---

## Sequencing summary

```
M1 shell ──► M2 components ──► M3 workflows ──► M4 PWA ──► (gate) ──► M5 Capacitor ──► M6 native ──► M7 polish
```

M1 delivers the largest perceived improvement per unit of change because it repairs every screen at once.
