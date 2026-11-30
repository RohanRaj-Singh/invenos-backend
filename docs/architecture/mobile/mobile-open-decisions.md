# Invenos — Mobile Open Decisions & Risk Register

**Status:** Open items. Each needs a decision before or during the cited milestone.

---

## 1. Decisions required

### D1 — Deploy transport: HTTPS or plain-HTTP LAN? · **blocks M4**
`lib/share-invoice.ts` requires `window.isSecureContext`. PWA install, Web Share, camera, and service workers all require HTTPS. A shop LAN deployment over `http://192.168.x.x` silently degrades sharing to "download + open WhatsApp".

- **Options:** (a) mandate HTTPS with a real or self-signed cert; (b) keep HTTP and accept degraded sharing; (c) HTTPS via a tunnel.
- **Owner decision needed.** Until then, M4 cannot be validated.

### D2 — Is offline operation a real requirement? · **blocks M4 scope**
No offline capability exists. Offline ERP requires caching authenticated HTML on the device.

- **Recommendation:** no offline in M4. Caching invoicing/customer data on a shared tablet is a **data-protection risk** (see D6).
- If required: scope it to read-only reference data (product catalogue, price list) with an explicit cache TTL and logout purge.

### D3 — Capacitor: adopt or not? · **gate for M5**
Laravel + Inertia is server-rendered; a Capacitor shell is a WebView around the hosted site unless native features are needed.

- **Recommendation:** adopt only if barcode scanning or native PDF handling becomes a validated requirement.
- Unresolved: WKWebView cookie/session persistence with Sanctum/CSRF — **must be verified by spike before any commitment**.

### D4 — Barcode scanning: needed at all?
Retail POS on a phone could use the camera. Chrome Android supports `BarcodeDetector`; **iOS Safari does not**. A `getUserMedia`-based library works on both **over HTTPS** (ties to D1); a native plugin ties to M5.

### D5 — Mobile checkout confirmation step
POS mobile currently submits directly from the payment drawer (`SaleBill.tsx:1338` → `handleRecordSale`), while desktop uses `ConfirmTransactionDialog`.

- Adding a confirm step is safer but adds a tap for every sale. **Product decision required.**
- Recommendation: confirm only when the cart is non-trivial (e.g. > 3 lines or a discount applied).

### D6 — Shared-device data policy
Shop phones/tablets are often shared between staff. Session persistence, PWA install, and any caching interact with this.

- Unresolved: should the PWA force re-login on launch? Should screenshots of customer data be blocked (not possible on web)?
- **Needs a security decision before M4/M5.**

### D7 — Breakpoint standardisation
POS uses `sm` (640px); lists use `md` (768px).

- **Recommendation:** standardise on `md` for layout switches and treat `sm` as "large phone" only. Changing POS from `sm` to `md` is a behavioural change — needs sign-off.

### D8 — Held-sale resume
`handleHoldSale` writes `sessionStorage['invenos-pos-held']` and the toast promises resumption, but **nothing reads it** (`SaleBill.tsx:755-768`, no consumer). This is a pre-existing broken promise, not mobile-specific.

- **Decision:** implement resume, or remove the toast. Leaving it is worse than either.

---

## 2. Risk register

| ID | Risk | Severity | Likelihood | Mitigation | Milestone |
| --- | --- | --- | --- | --- | --- |
| R1 | Shell height change regresses desktop scrolling | Medium | Medium | Full desktop screenshot diff before/after | M1 |
| R2 | `dvh` unsupported on older Android WebView → zero-height shell | **High** | Low | `@supports` fallback to `vh`; test on a real old device | M1 |
| R3 | Keyboard-inset heuristics wrong on iOS → sticky submit still hidden | Medium | **High** | Device testing, not emulation; `visualViewport` + tolerance | M1 |
| R4 | Dialog change affects 20+ call sites | Medium | Medium | Additive default (`max-h` + overflow) only; no structural change | M1 |
| R5 | POS regression breaks live sales | **High** | Medium | Mobile-only branch; run POS e2e; keep desktop path byte-identical | M3 |
| R6 | Adding confirmation slows cashiers | Medium | Medium | Conditional confirm (D5) | M3 |
| R7 | Service worker caches authenticated data | **High** | Low (if excluded) | No service worker in M4 | M4 |
| R8 | PWA install fails on iOS without `apple-touch-icon` | Low | Low | Include full icon set | M4 |
| R9 | Capacitor session/CSRF divergence | **High** | Medium | Spike before commitment | M5 |
| R10 | Two drawer implementations if Vaul is added later | Low | Low | Recorded decision: use `Sheet` | — |
| R11 | Radix/Base UI duplication causes dialog conflicts | Low | Low | Do not add Radix; do not refactor now | — |
| R12 | Touch-size changes leak to desktop | Low | Medium | `size="touch"` used only in mobile branches | M2 |
| R13 | Extracting shared mobile cards too early | Low | Medium | Extract on third consumer only | M2 |
| R14 | Contacts pagination bug mistaken for mobile-only | Medium | Low | Fixed as part of M3 but is a desktop bug too | M3 |
| R15 | Report tables made scrollable but still unreadable | Low | Medium | Add `hideOnMobile` per column, not just `min-w` | M3 |

---

## 3. Unverified assumptions (require physical devices)

All of the following are **code-level conclusions only** and must be confirmed on hardware:

1. iOS Safari keyboard actually covers `fixed bottom-0` elements in this app.
2. `env(safe-area-inset-bottom)` resolves correctly once `viewport-fit=cover` is added.
3. `100dvh` tracks the visual viewport during scroll on iOS 16/17.
4. Session cookies persist across PWA standalone launch on iOS.
5. `navigator.share({files})` works with a PDF on iOS 17 Safari (previously only verified as *failing* on Windows Chrome).
6. Android WebView (older devices) handles `dvh` and `visualViewport`.
7. Native `confirm()`/`prompt()` render correctly in mobile browsers used by shop staff (relevant to `PaymentsList.tsx:449`, `Transfers/Show.tsx:109`).

---

## 4. Explicitly out of scope for this audit

- Implementing any of the above.
- Changing dependencies, schema, or backend behaviour.
- Settings, Platform console, and Notifications depth review.
- Performance/query work for large datasets on mobile networks.
- Localisation/RTL.
