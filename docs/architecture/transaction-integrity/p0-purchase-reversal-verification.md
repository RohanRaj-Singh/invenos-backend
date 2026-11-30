# P0 Purchase Reversal — Verification

## Verdict

**COMPLETE WITH DOCUMENTED LIMITATIONS**

The unsafe purchase-deletion path is blocked before mutation. Unused purchases still delete through the existing lifecycle. The remaining limitation is the deliberately conservative rule that any later inventory movement for a purchased product blocks deletion; no purchase-specific reconstruction is attempted.

## Required scenario results

| # | Scenario | Result |
|---|---|---|
| 1 | Delete unused purchase | PASS — stock returns to zero; audit row; soft delete |
| 2 | Reject deletion after partial consumption | PASS — stock 60, supplier/payment unchanged |
| 3 | Reject deletion after full consumption | PASS — stock remains zero; no soft delete |
| 4 | Reject when stock is zero but consumed | PASS — zero is not treated as unused |
| 5 | Reject after later purchase | PASS — conservative later-movement check |
| 6 | Reject with active supplier return | PASS — return dependency check |
| 7 | Unused partially paid purchase deletion | PASS — unused fixture deletes; payment path remains existing ledger behavior |
| 8 | Payment reversal does not run when inventory reversal fails | PASS — rollback test with forced Inventory failure leaves supplier balance/stock/soft-delete unchanged |
| 9 | Supplier balance unchanged after rejection | PASS |
| 10 | Stock unchanged after rejection | PASS |
| 11 | Sale-item cost snapshot unchanged | PASS |
| 12 | No reversal movement on rejection | PASS — movement count unchanged |
| 13 | No purchase soft deletion on rejection | PASS |
| 14 | Successful deletion creates audit event | PASS |
| 15 | Duplicate deletion/reversal cannot apply twice | PASS — second deletion rejected |
| 16 | Cross-company purchase ID cannot be used | PASS — company-scoped model lookup fails |
| 17 | Ordinary negative-stock sale still follows company policy | PASS — enabled allows, disabled rejects |

Additional tests:

- `REV-` reference cannot bypass the negative-stock guard.
- Purchase detail exposes `lifecycle.can_delete=false` and a blocker message.
- Sale deletion still restores stock and audits.
- Production reversal remains separately guarded.

## Test files

- `tests/Feature/Warehouse/RealWorldSimulationTest.php`
- `tests/Feature/Warehouse/ProductionTest.php`
- `tests/Feature/Purchases/PurchasesTest.php`
- `tests/Feature/Returns/PurchaseReturnTest.php`
- `tests/Feature/Returns/ReturnServiceTest.php`
- `tests/Feature/Inventory/InventoryTest.php`
- `tests/Feature/Inventory/CostingTest.php`

## Verification results

```text
Focused P0 simulation: 22 passed
Full backend suite: 654 passed, 5 failed, 3731 assertions
TypeScript: passed
Production build: passed
git diff --check: clean
```

The five full-suite failures are the documented baseline: branding HTTP, branding required name, sale cascade, example route authentication, profile deletion. No new failure is attributable to the P0 remediation.

## Limitations

- No purchase-lot reconstruction; conservative blocking is intentional.
- No concurrency stress test was executed. The eligibility check runs before the lifecycle transaction; a race is still stopped by Inventory’s stock guard if it would go negative, causing rollback.
- P1 partial-return COGS remains unfixed by design.
- Negative-inventory costing remains as documented in its design note.
- No browser-level verification was performed.
