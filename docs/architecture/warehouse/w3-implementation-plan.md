# W3 Implementation Plan

**Status:** Implemented. W3 is finished-stock production only; W4 has not started.

## Scope executed

1. Audit the existing Inventory weighted-average cost behavior.
2. Add explicit Inventory production receipt/reversal operations.
3. Add the company-scoped production entry table and history fields.
4. Add `ProductionService` for validation, calculation, posting and reversal.
5. Add company-scoped production routes and permission/capability gates.
6. Add Warehouse production list, create and detail pages.
7. Add production summary/recent entries to the Warehouse dashboard.
8. Add focused tests and run Warehouse/regression checks.
9. Document costing, lifecycle, schema and verification.

## Out of scope

Bills of materials, raw materials, WIP, manufacturing orders, stages, machines, scheduling, MRP, assembly, advanced costing, generic orders, and a separate production costing engine.

## Key implementation choices

- Inventory remains the only writer of stock and cost.
- Production cost uses the existing weighted-average policy.
- Reversal stores the pre-production cost snapshot and only runs if there are no later inventory movements for the product.
- Production entry numbers are company-scoped (`PROD-YYYYMMDD-NNNN`).
- Client totals are ignored; the server recalculates total and unit cost.
- Duplicate submissions use a production idempotency key plus an Inventory idempotency key.
