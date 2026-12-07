# Milestones 3–6 — Units, Keyboard, Mobile, Cleanup

Completes the roadmap from `pos-purchase-ux-audit.md`. Milestone 3 (units) and 4 (keyboard) are behaviour changes; 5 is a layout fix; 6 is deletion.
**Branch:** `variation/clothing-erp`

---

## Milestone 3 — Adaptive unit selection (D-11, D-12, D-13)

**One control instead of four hand-rolled dropdowns.** `features/products/UnitSelector.tsx`, used by the POS desktop table, the POS mobile card list, and the Purchase Bill table:

| Units available | Control |
| --- | --- |
| 0 | plain unit label (or nothing) |
| 1 | plain text, e.g. "Piece" |
| 2 | two pills, one tap, no popup |
| 3+ | compact select |

Custom measurement options count toward the threshold, which is what makes weight products behave: a pack plus gram and kilogram is three options, so it stays a select.

**The quantity step was wrong in three different ways** and is now one function, `getStepForLine(unitId, factor)`:

- POS derived the step from the unit **id alone**. Real selling-unit ids are numeric, so they fell through to `1` — a 250 g pack stepped by 1 pack, and so did a per-gram line.
- Purchase desktop hardcoded `±1` on both stepper buttons while the number input used a different rule.
- Purchase mobile keyed on `item.baseUnitId`, which the mapped items **never set**, so it was always `1`.

The step now comes from what one unit actually holds: a pack worth ≥ 1 base unit steps by 1 (you don't sell half a "Pack of 10"), a sub-1 base unit steps in tens, a fractional unit steps by 0.1. Purchase mobile now passes `unitQty` so the derivation has something to read. Fractional steps round through `roundQuantity` so `0.1 + 0.1 + 0.1` does not become `0.30000000000000004`.

Purchase's `Step` also no longer hardcodes ±1 on an input whose `step` attribute said otherwise.

## Milestone 4 — Keyboard-first entry (D-17, D-18, D-19, D-21)

`useKeyboardShortcuts` was dead code with no importer, and had the same missing guard as the inline listener. It is now the single layer for both screens:

| Key | Action |
| --- | --- |
| `Ctrl/Cmd+Enter` | open the confirm step |
| `F2` | focus product search |
| `F3` | open the party picker (POS: customer) |
| `F4` | focus the price/quantity editor |
| `F9` | open payment |

**Guards, which are the point of the rewrite:**

- `Ctrl+Enter` never fires while a dialog or alertdialog is open, so it cannot double-submit from inside the confirm step or the payment sheet.
- Focus shortcuts are inert while the operator is typing (`input`/`textarea`/`select`/`contenteditable`), so F2 cannot yank focus out of the amount field. `F9` is the deliberate exception.
- `SearchBar` ignores `Ctrl/Cmd+Enter`, so one keystroke no longer both adds the highlighted product *and* opens the confirm dialog. That was a real double-action bug from the audit.

**The focus calls now actually work.** Both pages called `.focus()` on a ref that was never attached to any DOM node — silently a no-op after every sale. `SearchBar` is a `forwardRef` exposing a `focus()` handle, and both pages hold that ref.

Purchase Bill had **no** `Ctrl+Enter` handler at all despite the `⌘⏎` hint rendered on its record button. It now has one, with the same supplier/cart pre-checks as the button.

## Milestone 5 — Mobile keyboard inset (D-20)

`MobilePaymentDrawer` was the only bottom surface missing the keyboard inset (`MobileStickyActions` and `MobileBottomSheet` both had it). On a phone the amount input and Confirm sat at the bottom of a `fixed bottom-0` panel with nothing lifting them, so the keypad covered the two controls the operator needed. It now uses `--kb-inset`, `85dvh`, and safe-area padding like its siblings. This is almost certainly the original Android complaint.

## Milestone 6 — Cleanup (D-25, D-26)

Deleted, all confirmed to have zero importers:

- `features/billing/BillResponsiveWrapper.tsx` — imported by both pages, rendered by neither.
- `Pages/pos/_SaleBillPrototype.tsx`, `Pages/purchases/_PurchaseBillPrototype.tsx`, `Pages/inventory/components/_ProductFormPrototype.tsx` — mock-data prototypes on the abandoned `react-router-dom`.
- `Pages/pos/salebill/components/EditableQuantity.tsx` and its now-empty directory — byte-identical duplicate of the live `Pages/pos/components/` copy.

The e2e selector fix from Milestone 2 belongs here too: the three POS specs were skipping themselves because `getByRole('option')` matched nothing.

---

## Tests

| Suite | Result |
| --- | --- |
| `npm test` (frontend domain) | 35 passed |
| Full backend suite | 773 passed, 5 failed (pre-existing baseline) |
| `tsc --noEmit` | clean |
| `npm run build` | built |

New frontend coverage (`tests/js/unit-stepping.test.ts`, `unit-selector-shortcuts.test.ts`): the step derivation including the "numeric id no longer forces 1" regression, fractional accumulation, the 0/1/2/3+ selector threshold, and the shortcut guard matrix (no global key fires over an open sheet; focus keys are inert while typing; Ctrl+Enter suppressed while a dialog is open).

No backend tests were needed — these milestones are presentation-layer only. The 5 failures are unchanged from before Milestone 1.

---

## Incident during this work

I ran a PowerShell `Set-Content` replacement on `PurchaseBill.tsx`, which re-encoded the UTF-8 file as CP1252 and mangled every box-drawing character and typographic quote. Recovered losslessly with a CP1252→UTF-8 round-trip plus removal of a stray `?` byte left where the BOM had been; verified by diffing non-ASCII counts against `HEAD` and grepping for every mojibake signature. Line endings (CRLF) and content are verified intact. The lesson is mine: bulk in-place rewrites must go through `edit_file`, never shell redirection.

## Not done / open

- **E2E still not executed** — unchanged from Milestone 2, needs a dedicated test server rather than the dev database.
- **Two-unit pills on a narrow row**: the POS table's unit column is `w-24`-ish; a product with two long unit names will wrap. Worth a look on a real 768px tablet before shipping.
- **`F3` party picker in Purchase Bill** is not wired (the supplier combobox opens on click only). POS exposes it only as a placeholder since the customer popover manages its own open state.
- `DateRangeControl` ships a 1.1 MB chunk. Pre-existing, unrelated to these files, but it is the largest thing in the bundle.
