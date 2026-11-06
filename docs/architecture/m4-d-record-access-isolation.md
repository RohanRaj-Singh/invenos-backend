# Invenos M4-D — Record-Level Access and Artifact Isolation

**Status:** Implemented  
**Scope:** Show/print/PDF/download access, product-detail child records, shared report artifacts, recycle bin, and organization-scoped audit-log utility.  
**Not implemented in M4-D:** company stock read/write refactor (M4-E), frontend stale-data prevention (M4-F), and command-context/integrity cleanup (M4-G).

---

## 1. Objective

M4-B/C scoped operational reads and writes. M4-D closes the remaining direct-access paths where a user could reach another company's record or artifact by id, filename, or a child relation:

- Print/PDF endpoints.
- Detail endpoints for returns and related documents.
- Product detail history lists.
- Shared report files.
- Recycle bin restore/delete.
- Audit-log utility.

---

## 2. Fixes

### Product detail child records

`ProductController@show()` previously loaded:

- `SaleItem` rows for the product without a sale-company predicate.
- `PurchaseBillItem` rows for the product without a purchase-company predicate.

Products are organization-owned, so two companies in the same organization can share a product. The history queries now use `whereHas('sale')` / `whereHas('purchaseBill')`, applying the M4-B company scopes. A company sees only its own sale/purchase history for the shared product.

### Print and PDF endpoints

Verified and regression-tested:

- `/sales/{id}/print`
- `/sales/{id}/pdf`
- `/purchases/{id}/print`
- `/payments/print/receipt/{id}`
- `/returns/{id}`

All resolve records through company-scoped services/models. A cross-company id returns 404 before rendering.

### Shared report artifacts

`ReportShareController` previously wrote PDFs to the system temp directory with a generic `share_...` prefix and downloaded any matching temp file. The only protection was an unguessable `tempnam()` name.

Shared files are now named:

```text
invenos-share-{companyId}-{random}.pdf
```

The download endpoint derives the active company id and requires the exact company prefix. A file created for Company B cannot be downloaded from Company A even if the filename is known.

### Recycle bin

`RecycleBinController` already resolves records through the M4-B model scopes:

- Products are organization-scoped.
- Contacts, sales, purchases, consultations, and prescriptions are company-scoped.

M4-D adds regression coverage that the list excludes another company's records and that a cross-company restore is rejected.

### Audit-log utility

`AuditLogController` previously queried all audit logs installation-wide. It now:

- Requires the active organization context.
- Filters logs, event filter values, and user filter values to that organization.
- Uses organization-scoped lifecycle audit stamping.

`Services\Lifecycle\AuditService` and `BackupController` now stamp `organization_id` from `OrganizationContext`, falling back to the active company's organization.

**Migration note:** lifecycle audit rows created before this change do not have `organization_id` and will not appear in the organization-scoped utility. Backfill/cleanup is tracked under M4-G.

### Prescription images

The M4-B parent-prescription check remains in place for image index/store, and delete/download resolve through `whereHas('prescription')`.

---

## 3. Tests

Added `tests/Feature/Company/RecordAccessIsolationTest.php`:

1. Product detail shows no sale/purchase history from another company sharing the same organization product.
2. Cross-company sale print, sale PDF, purchase print, payment receipt, and return detail return 404.
3. Report share downloads are company-bound.
4. Recycle bin excludes and cannot restore another company's sale.
5. Audit-log utility is organization-scoped.

### Full suite

```
329 passed / 13 failed
```

The 13 failures are the same pre-existing failures recorded through M4-A/M4-B/M4-C.

---

## 4. Remaining Work

| Phase | Remaining work |
| --- | --- |
| M4-E | Move inventory balance/cost reads and writes to `company_product_stock` |
| M4-F | Frontend company context and stale-data prevention on company switch |
| M4-G | Backfill legacy audit-log organization ids, resolve legacy product SKU duplicates, command company context, integrity checks, final isolation regression |
