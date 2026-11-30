# Invenos — Mobile Testing Strategy

**Status:** Proposal. Defines what can be automated and what must be physically verified.

---

## 1. Guiding principle

**Browser emulation proves layout, not behaviour.** Device emulation resizes the viewport; it does not reproduce the iOS keyboard, safe-area insets, WebView quirks, or the native share sheet. Every statement in the audit derived from emulation is labelled as such.

Split the strategy accordingly:

| Layer | Tool | Confidence |
| --- | --- | --- |
| Desktop regression | Playwright (installed: `@playwright/test ^1.65.1`) | High |
| Mobile layout | Playwright viewport emulation | Medium — layout only |
| Touch targets | Static audit + Playwright bounding-box assertions | High |
| Backend behaviour | `php artisan test` | High |
| Keyboard, safe area, share sheet | **Physical devices** | Only source of truth |

---

## 2. Automated — backend (already in place)

`php artisan test` — baseline is **5 known pre-existing failures** (Branding ×2, `Database\SalesTest` cascade, `ExampleTest`, `ProfileTest`). Any mobile milestone must not add failures.

Relevant existing suites:
- `tests/Feature/Dashboard/DashboardRedesignTest.php`
- `tests/Feature/Company/*` (isolation, roles, settings)
- `tests/Feature/Sales/BulkSaleActionsTest.php`, `SaleReceiptPhoneTest.php`
- `tests/Feature/Company/EmployeeCapabilityTest.php`

**No new backend tests are needed for M1/M2** — they change presentational code only. M3 changes should be UI-only too; if a controller changes, a test is mandatory.

---

## 3. Automated — Playwright

Config exists (`playwright.config.ts`). Add a mobile project:

```ts
projects: [
  { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  { name: 'iphone',  use: { ...devices['iPhone 14'] } },
  { name: 'pixel',   use: { ...devices['Pixel 7'] } },
]
```

### 3.1 Shell assertions (M1 acceptance, automatable)
1. `/` , `/sales`, `/inventory`, `/sales/pos`, `/returns` render with **no horizontal page overflow**: `document.documentElement.scrollWidth <= innerWidth + 1`.
2. Bottom nav is visible and not overlapped: bounding box `.bottom` ≤ `innerHeight`.
3. Every `[data-slot=button]` inside a mobile branch has height ≥ 44px.
4. Every open dialog's action button is inside the viewport: open the dialog, assert the confirm button's bounding box is within `innerHeight`.
5. Pagination row does not overflow at 360px.

### 3.2 Interaction assertions (M3)
- POS: add product → change qty with a custom unit → apply cart discount → hold → resume → checkout. Assert the POST payload matches the desktop payload shape (same `checkout_idempotency_key` semantics).
- Returns: select 3 items, expand each, submit; assert 3 items in the request.
- Transfers: tap Confirm twice rapidly; assert exactly one POST.

### 3.3 What Playwright cannot assert
- Whether the iOS keyboard actually covers a sticky footer.
- Whether `env(safe-area-inset-bottom)` resolves to a non-zero value.
- Whether the OS share sheet accepts a PDF.
- Whether `dvh` tracks the iOS toolbar.

Do **not** write green tests that imply these are covered.

---

## 4. Physical device matrix (mandatory before release)

| # | Check | Android Chrome | Android PWA | iOS Safari | iOS PWA | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | App fills viewport, no clipped content | ☐ | ☐ | ☐ | ☐ | R2 |
| 2 | Bottom nav clears home indicator | ☐ | ☐ | ☐ | ☐ | R3 / safe area |
| 3 | Keyboard does not cover POS checkout | ☐ | ☐ | ☐ | ☐ | **highest risk** |
| 4 | Tall dialogs scroll; buttons reachable | ☐ | ☐ | ☐ | ☐ | M1 |
| 5 | Sticky submit visible with keyboard | ☐ | ☐ | ☐ | ☐ | D5 |
| 6 | Session persists across app relaunch | n/a | ☐ | n/a | ☐ | unverified |
| 7 | PDF download / view | ☐ | ☐ | ☐ | ☐ | WKWebView differs |
| 8 | Share invoice to WhatsApp (PDF attached) | ☐ | ☐ | ☐ | ☐ | needs HTTPS (D1) |
| 9 | Back navigation (gesture + hardware) | ☐ | ☐ | ☐ | ☐ | Inertia history |
| 10 | Company switch resets cart/state | ☐ | ☐ | ☐ | ☐ | M4-F behaviour |
| 11 | Pull-to-refresh does not break layout | ☐ | ☐ | ☐ | ☐ | — |
| 12 | Dark mode / contrast | ☐ | ☐ | ☐ | ☐ | — |
| 13 | Virtual keyboard does not break sticky filters | ☐ | ☐ | ☐ | ☐ | — |

Minimum hardware for sign-off: **one Android (Chrome 12x) and one iPhone with a home indicator (iOS 17+)**.

---

## 5. Scenario coverage (functional, any viewport)

Must be exercised per milestone, on a phone-sized viewport at minimum:

| Scenario | Why |
| --- | --- |
| Empty dataset | `MobileEmptyState`; dashboards return empty arrays |
| Large dataset (500+ rows, 7-column report) | Table compression / scroll behaviour |
| Long strings (customer name, product, address) | Truncation vs wrap decisions |
| Currency formatting | `formatCurrency` on narrow cells; PKR can be 12+ chars |
| Permission-restricted user (salesman) | Nav and action hiding; no financial props |
| Company switch | State reset; correct data isolation |
| Offline / slow 3G | Loading states; double-tap guards on transfers |
| Server error (500) | Error state, not a blank screen |
| Deep link refresh | Inertia page reload on a nested route |

---

## 6. Regression gate per milestone

Every milestone must pass:

```
php artisan test            # no new failures vs the 5-failure baseline
npx tsc --noEmit            # zero errors
npm run build               # succeeds
git diff --check            # no whitespace errors
```

Plus desktop screenshots of dashboard, POS, sales list, product list, reports — compared against the pre-change baseline. Desktop must be visually unchanged in M1/M2.

---

## 7. Definition of "verified"

| Term | Meaning |
| --- | --- |
| **Verified** | Reproduced on a physical device, or asserted by an automated test in CI |
| **Assumed** | Derived from reading code/spec only |
| **Recommendation** | A proposal, not an observation |

Any release note must state which of these applies to each claim.
