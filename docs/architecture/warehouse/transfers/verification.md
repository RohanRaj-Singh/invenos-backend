# Transfer Verification

## Automated coverage

`tests/Feature/Warehouse/TransferTest.php` covers:

- full 100-unit dispatch and receipt;
- partial receipts;
- damaged quantity ownership/resolution;
- missing quantity source restoration at original cost;
- duplicate dispatch and duplicate receipt prevention;
- cancellation before receipt and rejection after partial receipt;
- Retail source-route denial and Warehouse self-receipt denial;
- unauthorized receiving;
- destination unit conversion and purchase-cost update;
- cross-company mapping rejection;
- company-scoped, permission-filtered notifications;
- source/destination screen rendering.

Existing Warehouse and Inventory tests remain in the regression set.

## Commands

```powershell
php artisan test tests/Feature/Warehouse
php artisan test tests/Feature/Inventory
php artisan test
npx tsc --noEmit
npm run build
git diff --check
```

## Current result

- Transfer-focused tests: **all passing**.
- Full suite: **690 passed / 5 failed**.
- The five failures are the existing unrelated baseline failures:
  - `BrandingTest` x2
  - `Database\SalesTest` sale cascade
  - `ExampleTest`
  - `ProfileTest` account deletion
- TypeScript validation and production build passed.
- `git diff --check` is clean.

Do not hide new failures behind the baseline.
