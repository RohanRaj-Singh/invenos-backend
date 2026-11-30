# Invenos — Mobile Screen Redesign Matrix

**Status:** Audit + classification. No implementation.
**Classification legend**

| Class | Meaning |
| --- | --- |
| **A — Reuse with minor changes** | Existing mobile behaviour is sound; needs touch targets, safe area, or a small fix. |
| **B — Mobile component variants** | Same page, but one or more sub-components need a mobile variant (sheet, sticky bar, card). |
| **C — Substantially different mobile layout** | Current mobile path is a compromise; the page needs its own composition below the breakpoint. |
| **D — Dedicated mobile workflow** | The desktop interaction model does not survive on a phone; needs a purpose-built flow (still on the same routes/endpoints). |

---

## Matrix

| # | Screen | Class | Current mobile behaviour (verified) | Required change |
| --- | --- | --- | --- | --- |
| 1 | Login / Forgot / Reset / Confirm | **A** | `min-h-screen flex items-center p-4` centred card | `dvh` height, `inputMode`/`autoComplete` on email+password, 44px submit |
| 2 | Workspace / company select | **A** | `WorkspaceLayout` stacks; company cards full-width | Verify at 390px; ensure switcher reachable inside Workspace |
| 3 | Dashboard `/` | **A** | Reflow; `DataTable` already has `hideOnMobile` + `min-w-[420px]` | 44px `DateRangeControl` presets; drop `min-w` when ≤2 columns |
| 4 | Warehouse dashboard | **A** | Reflow; same table system | Add `hideOnMobile` to low-stock table; 44px presets |
| 5 | **POS `/sales/pos`** | **D** | Separate `sm:hidden` branch + `MobileCartList` + `MobilePaymentDrawer` | Fix `calc(100vh - 250px)` → flex; add mobile discount, hold/resume, clear, confirm step; unit-aware steppers; sticky checkout above keyboard; undo on remove; empty state |
| 6 | Products list | **A** | **Dedicated card view** (`md:hidden`) | Touch targets; make pagination wrap/scroll |
| 7 | Product details | **B** | Reflow; six 28px action buttons | Sticky action bar (sheet) on mobile; `AdjustStockDialog` becomes a scrollable sheet |
| 8 | Inventory adjust | **B** | Form reflow, inputs `h-10` | Dialog → `MobileBottomSheet`; 44px submit |
| 9 | Sales list | **A** | **Dedicated card view**; bulk checkboxes | Enlarge checkbox hit area + row-open target to 44px; debounce search stays |
| 10 | Sale detail | **B** | Reflow; horizontally scrolling action strip | Sticky action bar; delete dialog → sheet (reason + action reachable with keyboard) |
| 11 | Sale print / PDF | **B** | No app shell; `print.css` | Replace `min-w-[560px]` invoice table with a stacked compact layout below `sm`; keep print output identical |
| 12 | Purchases list | **A** | Mobile cards exist | Touch targets |
| 13 | Purchase bill (create) | **D** | Mirrors POS; same `calc(100vh - 250px)` at `PurchaseBill.tsx:721` | Same treatment as POS |
| 14 | Purchase detail | **B** | Reflow | Sticky actions; dialog → sheet |
| 15 | Warehouse adjustments | **A** | Reflow; table `min-w-[640px]` | Keep h-scroll but add sticky first column, or card view |
| 16 | Warehouse reports | **A** | Reflow; `min-w-[720px]` | Card view or sticky first column |
| 17 | Warehouse production (list) | **A** | **Dedicated card view** (`md:hidden`) | Touch targets only |
| 18 | Production create / show | **B** | Reflow; dialogs `sm:max-w-md` | Dialogs → scrollable sheet; 44px submit |
| 19 | Transfers list | **A** | Card list (mobile-native) | Enlarge filter pills |
| 20 | **Transfers show (receive)** | **B** | Reflow; 1-tap irreversible confirm | **Add confirm dialog + processing guard**; replace `window.prompt` with a sheet containing a reason field; sticky "Confirm stock" bar |
| 21 | Transfers create (dispatch) | **C** | Line rows collapse to 5 stacked fields each; `w-44` fixed search | Mobile line editor: one card per line with a compact qty/unit control; search full-width; running total in a sticky footer |
| 22 | Contacts list | **A** | **Dedicated card view** | Fix missing pagination (also desktop); larger add button |
| 23 | Contact detail | **A** | Reflow; 2-col info grid truncates | `tel:`/`mailto:` links; allow wrapping instead of truncation |
| 24 | Reports landing | **A** | Full-card buttons — cleanest screen | None beyond touch sizing |
| 25 | Report tables (15+) | **C** | `ReportTable` scrolls but columns compress (no `min-w`) | Add `min-w` + per-column `hideOnMobile`; consider card view for the 7-col reports (Day Book, Low Stock) |
| 26 | Returns (`ReturnPage`) | **C** | **Dedicated card view** but 16px checkbox + 24px chevron | Rebuild the item row: full-row tap to select, 44px expand control, sticky "Process Return" above keyboard |
| 27 | Return list / details | **A** | Reflow; `w-64` fixed search | `w-full sm:w-64` |
| 28 | Settings | **A** | Reflow; `calc(100vh - 57px)` on desktop split | Replace hard calc with flex |
| 29 | Notifications | **A** | Popover menu | Sheet on mobile (reuse `MobileBottomSheet`) |
| 30 | Platform console | **A** | `WorkspaceLayout` | Out of mobile-first scope; verify not broken |

---

## Counts

| Class | Screens |
| --- | --- |
| A — reuse with minor changes | **19** |
| B — mobile component variants | **7** |
| C — substantially different layout | **3** (transfers create, report tables, returns) |
| D — dedicated mobile workflow | **2** (POS, purchase bill) |

**Conclusion:** 19 of 30 screens need only touch-target/safe-area polish. Only 5 need genuine re-composition. This is why the roadmap front-loads shell + design-system work.

---

## Cross-cutting fixes (apply to the A and B classes alike)

1. **Dialog strategy.** `dialog.tsx` gains `max-h-[85dvh] overflow-y-auto` by default, and a `MobileBottomSheet` alternative for tall content. This single change unblocks screens 7, 8, 10, 14, 18, 20, 26.
2. **Touch tier.** Add `size="touch"` (`h-11`, 44px) to `buttonVariants`, and a hit-area wrapper for `Checkbox`. Used on mobile branches only, so desktop density is unchanged.
3. **Safe area + dynamic viewport.** One shell change; benefits all 30.
4. **Sticky action bar** (`MobileStickyActions`) with keyboard inset — used by 6 screens.
