# Warehouse Implementation Roadmap

**Status:** W1 capability foundation complete. W2 operational stock foundation complete. W3 lightweight production complete with documented reversal limitations. The P0 purchase-deletion integrity defect, P1 partial-return COGS, and positive-adjustment valuation policy are resolved. Negative-inventory costing remains design-only. W4 has not started.

See `transaction-integrity/p0-purchase-reversal-verification.md`, `transaction-integrity/p1-return-cogs-implementation.md` and `business-simulations/final-business-simulation-report.md`.

## 1. Debt classification

| Stabilization debt | Warehouse impact | Decision |
|---|---|---|
| P2 reporting read models | Warehouse reports could become another direct SQL consumer | **Should fix during W5:** add Warehouse read-model query services/views; do not write through reports |
| P2 broad Company relations | Product/contact/transfer relations can make Warehouse a second god model | **Defer:** use extension-owned query services; do not expand Company with transfer/production relations |
| P3 capability admin UI | Warehouse capability overrides need an operational path | **Defer:** business-type selection is in W1; a company capability override editor remains W2/W5 work |
| P3 JSON configuration versioning | Warehouse settings may grow unversioned | **Defer:** no Warehouse settings group was introduced in W1; add schema versioning when the first Warehouse settings are added |
| Existing eight baseline test failures | They can mask new Warehouse regressions | **Must not hide:** keep baseline list explicit in every milestone; do not weaken assertions |

## 2. W1 — Business Unit Foundation (completed)

**Status:** Completed. Existing companies resolve as Retail; Warehouse companies receive the Warehouse profile; Warehouse permissions are registered; Workspace exposes business-type selection; capability and permission tests pass.

- Add `companies.business_type` (default `retail`) and backfill.
- Add retail/warehouse profiles to `config/capabilities.php`.
- Make `CompanyCapabilityService` profile-aware for a company.
- Add company creation/edit business-type selection in Workspace.
- Initialize/default capabilities without creating duplicate rows; overrides remain explicit.
- Add Warehouse capability definitions (not workflows).
- Add Warehouse permissions to the catalog and role maps.
- Add Warehouse navigation entries (capabilities/permissions).
- Add minimal capability read/override UI.
- Add tests for business type, defaults, dependencies, isolation and disabled capabilities.

### Verification

- Existing companies still default to retail.
- Warehouse company gets warehouse defaults.
- Disabling inventory disables sales/purchasing/warehouse dependencies.
- Enabling a warehouse capability does not grant permission.
- Cross-company isolation remains intact.
- No mock data or new frontend shell.

### Exit criteria

A Warehouse company can be created, selected, entered, and shows only permitted shared modules plus empty Warehouse navigation. No production/transfer screens are operational yet.

## 3. W2 — Warehouse Operations and Receiving (completed with limitations)

**Status:** Completed and documented. Implemented: Warehouse dashboard, stock overview, adjustments, inventory history, Warehouse reports, capability/permission gates and audit fields. Immediate purchase receiving remains the chosen model; staged/partial receiving and landed costs are deferred.

- Decide immediate vs staged purchase receiving (open decision).
- If staged, add receipt state/quantities without duplicating PurchaseService.
- Add additional-cost model and allocation (if approved).
- Add Inventory cost update through public operations.
- Add Warehouse stock overview and operational reports as read models.
- Add adjustment/receiving permissions and tests.

### Verification

- Purchase creates correct payable and ledger behavior.
- Stock valuation includes approved additional costs.
- Partial/duplicate receiving behavior is covered if staged receiving is chosen.
- Cross-company supplier/product access is rejected.
- Existing Purchases tests remain unchanged.

## 4. W3 — Production Entry (completed with documented limitations)

**Status:** Completed. Implemented production entries, weighted-average Inventory receipt, guarded reversal, pages, dashboard summary, capability/permission enforcement and tests. See `w3-production-lifecycle.md`.

### Scope

- Add production entry + cost breakdown model.
- Add calculation and validation.
- Add an Inventory production receipt intent (Inventory remains sole writer).
- Add history/report and reversal/compensating entry.
- Add permissions/navigation.
- Tests: cost arithmetic, unit cost, stock receipt, duplicate prevention, reversal, company isolation.

### Verification

- Example 20,000 + 2,000 + 3,000 = 25,000 / 100 = 250.
- No raw-material/BOM/WIP behavior.
- No cash ledger row unless an actual expense is recorded separately.
- Production entry cannot reference another company’s product.

## 5. W4 — Wholesale and Transfers

### Scope

- Wholesale price field/fallback and `wholesale` sale source.
- SaleService wholesale price resolution under capability.
- Transfer tables and state machine.
- Inventory transferOut/transferIn public operations, or a dedicated Inventory transfer contract.
- Dispatch, in-transit reporting, notifications, partial receipt, damage/shortage, cancellation/reversal.
- Destination product mapping policy.
- Permissions on both source and destination.
- Tests: duplicate receipt, over-receipt, partial receipt, reversal, no accidental ledger entries.

### Verification

- Source stock decreases once on dispatch.
- Destination stock increases only on receipt.
- In-transit remains visible until receipt/short-close.
- No revenue/expense/cash/commission is created for an internal transfer.
- Transfer between companies cannot bypass company membership.
- Cross-organization transfer remains blocked until approved.

## 6. W5 — Dashboard, Reporting and Hardening

### Scope

- Warehouse dashboard widgets: inbound transfers, production, wholesale, stock.
- Warehouse reports using read models.
- Capability-aware quick actions and navigation.
- Regression tests across company ERP and Warehouse.
- Tenant/permission/security tests.
- Performance review for transfer and reporting queries.
- Documentation and operational runbooks.

### Verification

- Existing Company workflows pass.
- Full suite baseline failures are unchanged or explicitly resolved.
- No mock data in live pages.
- No new direct stock writes outside Inventory.
- No Warehouse dependency from shared domains.

## 7. Test matrix

### Business unit

- Retail default and existing-company backfill.
- Warehouse creation and profile.
- Capability dependency/override/disablement.
- User access across two companies.
- Cross-company isolation.

### Inventory

- Purchase receipt, adjustment, production receipt, transfer dispatch/receipt, partial receipt, duplicate receipt, valuation, rollback.
- Archived product behavior.

### Financial

- Purchase ledger, wholesale sale ledger, no internal-transfer ledger, return/reversal.

### Security

- Unauthorized route access.
- Cross-company stock/document access.
- Disabled capability direct HTTP access.
- Source/destination transfer authorization.
- CSRF/validation boundaries.

### Frontend

- Capability-aware navigation.
- Warehouse dashboard/incoming badge.
- Mobile layout.
- No mock data imports.

## 8. Baseline failures to preserve

The stabilization suite reported:

1. Branding test — HTTP update.
2. Branding test — requires name.
3. Dashboard report shape.
4. Database sale cascade expectation.
5. Example route auth redirect.
6. Profile account deletion.
7. Reports inventory shape.
8. Sales insufficient-stock expectation.

Do not mark these as passing without an actual fix. Do not hide new failures behind them.
