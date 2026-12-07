# Fix — Mobile and Desktop Layouts Rendered Together

**Reported:** on desktop/the responsive view, the mobile elements appeared alongside the desktop ones, overlapping.
**Branch:** `variation/clothing-erp`

## Cause

`MobileStickyActions` is a fixed overlay:

```tsx
className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur"
```

It had no breakpoint. Its **spacer** was `sm:hidden`, but the bar itself was not — so on any viewport `>= 640px` the bar stayed `fixed` at `bottom-0` at `z-30` while the spacer collapsed.

Both callers render their own desktop action bar at that same breakpoint:

| Page | Mobile bar | Desktop counterpart |
| --- | --- | --- |
| POS | `MobileStickyActions` (cart footer, Total + Proceed to Payment) | `PaymentPanel` in `hidden sm:block` |
| Purchase Bill | `MobileStickyActions` (Total + Proceed to Payment) | `PaymentPanel` in `hidden sm:block` |

So on desktop the mobile checkout bar sat directly on top of the payment panel — the two layouts visibly overlapping, exactly as reported. It was a `fixed` element, so it also stayed on screen while the rest of the page scrolled.

The responsive **containers** were correct: I checked the div nesting depth around every split in both pages and it balances (`hidden sm:flex` desktop block closes before the `sm:hidden` mobile pane opens, and the desktop payment wrapper is balanced too). The only defect was the missing breakpoint on the overlay.

## Fix

One line, in `features/mobile/MobileStickyActions.tsx` — the bar is now `sm:hidden`, matching its own spacer and its own name:

```diff
- 'fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur',
+ 'fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur sm:hidden',
```

Fixing it in the component rather than at the two call sites covers both pages and any future caller, and keeps the bar and its spacer on the same breakpoint — they can no longer disagree.

## Why the spacer measurement still works

The bar is `display:none` at `>= 640px`, so `offsetHeight` reads `0` there. That value only feeds the spacer, which is itself `sm:hidden`, so a `0` height on desktop is never rendered. No effect.

## Verification

| Check | Result |
| --- | --- |
| `tsc --noEmit` | clean |
| `npm run build` | built |
| Built asset contains the fix | `inset-x-0 bottom-0 … sm:hidden` present in the emitted chunk |
| `.sm\:hidden` rule in built CSS | present |
| Full backend suite | 773 passed, 5 pre-existing failures |

Not verified on a real device — I did not run the app in a browser at 390/768/1440, so please confirm the overlap is gone at tablet width, which is where `PaymentPanel` and the bar previously coexisted.

## Related checks I did

- `MobilePaymentDrawer` (`fixed bottom-0`, `z-50`) is only mounted when `showMobilePayment` is true, so it cannot collide with a desktop surface at rest. Left alone.
- `BottomNav` already has `md:hidden`.
- `RouteProgress` is a 2px top bar, intentional at all widths.
- Both pages were confirmed to have balanced container nesting, so there is no second overlapping-layout source.
