# Warehouse W1 — Capability Foundation Verification

**Status:** Complete  
**Scope:** Business type, profile-aware capabilities, Warehouse capability/permission definitions, company creation/edit controls, frontend visibility, tests.

## Implemented

### Database

- Added `companies.business_type` (`varchar(50)`, default `retail`, indexed).
- Existing companies resolve as Retail.
- Added `config/business_types.php` with `retail` and `warehouse`.

### Capabilities

- Added Retail and Warehouse profiles in `config/capabilities.php`.
- Added `warehouse.core`, `warehouse.production`, `warehouse.transfers`, `warehouse.wholesale`.
- `CompanyCapabilityService` resolves the company’s business type/profile before applying company overrides.
- Dependencies remain validated.
- Company overrides are not erased by a business-type/profile change.
- No platform-wide capability switch was added; the limitation is documented in `warehouse-permissions-and-capabilities.md`.

### Permissions

Added to `PermissionCatalog` and the legacy permission map:

```text
warehouse.view
warehouse.production.view/create/reverse
warehouse.transfers.view/create/dispatch/receive/cancel/reverse
warehouse.reports.view
```

Existing Admin/Salesman roles were retained. Admin receives the new permissions through the existing “all company permissions” profile; Salesman does not, but explicit membership overrides may grant them. No Warehouse role was added.

### Company creation and changes

- Workspace company creation accepts and validates `business_type`.
- Defaults to `retail`.
- Warehouse can be selected by authorized administrators.
- Workspace lists business type and whether it can be changed.
- Company settings displays the business type.
- Business-type changes are blocked after operational documents exist. The check covers sales, purchases, expenses, returns, inventory transactions, financial transactions and commission calculations.

### Frontend

- Company creation/edit dialog includes a business-type selector.
- Business-type badge shown in Workspace company cards.
- Business type shown in company settings.
- Existing capability-aware navigation remains the single navigation source.
- No Warehouse operational pages/navigation were added, because no operational pages exist yet.
- No mock data was introduced.

## Tests

| Check | Result |
|---|---|
| W1 focused tests (`BusinessTypeTest`, `CompanyCapabilityTest`, `WorkspaceHubTest`) | **22 passed** |
| Full backend suite | **598 passed, 8 failed** |
| Failures | All match the documented pre-existing baseline; no new W1 regression |
| TypeScript (`tsc --noEmit`) | Passed |
| Production build (`npm run build`) | Passed |
| Migration | `2026_11_27_000011_add_business_type_to_companies_table` applied |

## Known limitations

- Platform-wide capability disablement is not implemented.
- No capability-override administration screen was added.
- Warehouse operational routes/pages are intentionally absent.
- Production, transfers, wholesale behavior, in-transit inventory, receiving changes, landed costs and Warehouse reports are not implemented.

## Retail preservation

- Existing companies have `retail` and the retail profile.
- Existing Admin/Salesman behavior and permission overrides are preserved.
- Existing shared modules remain available to Warehouse through the retail-compatible core profile.
- No stock, sales, purchasing, return, ledger or reporting behavior was changed.
