# Reporting Inventory & Employee Attribution

**Scope:** sales, purchases, payments, commissions, inventory/financial reports
**Status:** Implemented on top of the existing report services and components. No parallel report engine or commission ledger was introduced.

---

## 1. Report inventory

| Report | Route | Backend | Filters | Exports / print |
| --- | --- | --- | --- | --- |
| Sales Register | `/reports/sales` | `ReportController@salesRegister` → `SalesReportService@register` | preset/custom date, user (salesman, cashier or creator), payment status, customer | CSV (filters applied), print, share |
| Employee Performance | Embedded in Sales Register | `SalesReportService@employeePerformance` | Same date/attribution filters | Covered by Sales Register CSV |
| Purchase Register | `/reports/purchases` | `PurchaseReportService@register` | preset/custom date, supplier (existing backend), payment status | CSV (filters applied), print, share |
| Stock Report | `/reports/stock` | `InventoryReportService@stockReport` | date, product/category/search/status | CSV/Excel, print; gated by `reports.view_financial` |
| Low Stock | `/reports/stock/low-stock` | `InventoryReportService@lowStock` | date/category/search | CSV |
| Stock Ledger | `/reports/stock/ledger` | `InventoryReportService@stockLedger` | date/product/type/search | CSV |
| Product Ledger | `/reports/product-ledger` | `ProductReportService@timeline` | date/product | Print/share; gated by `reports.view_financial` |
| Day Book | `/reports/day-book` | `DayBookReportService@generate` | preset/custom date | CSV, print/share; gated by `reports.view_financial` |
| Financial Overview | `/reports/financial-overview` | `FinancialReportService@overview` | date | print/share; gated by `reports.view_financial` |
| Profit & Loss | `/reports/pnl` | `SalesReportService@profit` | date | print/share; gated by `reports.view_financial` |
| Cash Flow | `/reports/cash-flow` | `FinancialReportService@cashFlow` | date | print/share; gated by `reports.view_financial` |
| Balance Sheet | `/reports/balance-sheet` | `FinancialReportService@balanceSheet` | date | print/share; gated by `reports.view_financial` |
| Party Statement / customer & supplier ledgers | `/reports/party`, `/reports/customers/ledger`, `/reports/suppliers/ledger` | `PartyLedgerService`, `ContactReportService` | date, contact/party type | print/share; gated by `reports.view_financial` |
| Commission History | `/company/commissions` | `CommissionController@index` → `CommissionService@history` | employee, status, period from/to | No export in this pass |

Payments are an operational list, not a report page:

| Screen | Route | Backend | Filters |
| --- | --- | --- | --- |
| Recorded Payments | `/payments` | `PaymentController@index` → `PaymentService@search` | date range, method, collected by, search/type |
| My Commission | `/company/commissions/mine` | `CommissionController@mine` | own records only |

---

## 2. Sales attribution semantics

The report uses distinct columns:

| Field | Meaning | Source |
| --- | --- | --- |
| Salesman | Employee credited with the sale | `sales.salesman_id` |
| Cashier | Employee who processed checkout | `sales.cashier_id` |
| Created by | Authenticated username that created the record | `sales.created_by` |
| Collected by | Employee who recorded a payment | `financial_transactions.collected_by_id` |

They are not interchangeable. Employee performance groups by **salesman_id** only. It displays `Unassigned` for historical sales with no salesman rather than assigning them to someone else.

Sales report visibility:

- A user with `sales.view_all` sees the permitted company-wide result.
- A user without it sees only sales where they are salesman or cashier, including when they reach the report through `reports.view`.
- The employee dropdown contains only active members of the active company.
- Company scope remains enforced by `CompanyScope` and `belongsToCompany`.

---

## 3. Sales Register additions

New filters:

- User (`user_id`) — a single “All Users” selector matching sales where the selected user was salesman, cashier, or creator. This replaces the three separate employee selects.
- Payment status (`status`)
- Customer (`contact_id`)
- Existing preset/custom date range

Summary is separated into:

- Transactions
- Gross Sales
- Discounts
- Returns
- Net Sales (gross − returns)
- Collected (amount paid, not revenue)
- Outstanding
- Average Sale

Returns are deducted from gross sales for net sales; they are never counted as new sales. If an employee filter is active, returns are restricted to sales attributed to that employee where the return references the original sale.

Employee Performance columns: Employee, Sales, Gross Sales, Returns, Net Sales, Average Sale. It is a grouped section inside the Sales Register, not a separate page. Voided/cancelled sales follow the existing sales-report rules (the application's sale list already excludes voided records where applicable).

---

## 4. Commission reporting

Enhanced the existing Commission History rather than adding another ledger.

Definitions:

| Metric | Definition |
| --- | --- |
| Earned | Total commission + adjustments for non-void calculations |
| Approved | Total net commission for `approved` and `paid` calculations |
| Paid | `paid_amount` for calculations in `paid` status |
| Outstanding | Approved minus actually paid; it is not a cash movement |

A calculated or approved commission is not a payment. Payouts remain recorded by the existing `FinancialTransaction` integration; reporting only reads calculations, entries, adjustments and payout fields. No report creates financial transactions or duplicate expenses.

Filters: employee, status (`draft`, `approved`, `paid`, `void`), commission period from/to. Adjustments are shown separately, net commission is shown, and voided calculations are excluded from earned/approved totals. `commissions.manage` remains required for the History screen; `commissions.view` only exposes the user's own records.

---

## 5. Permission matrix for reporting

| Capability | Requirement |
| --- | --- |
| Sales Register / Employee Performance | `reports.view`; own-sales restriction unless `sales.view_all` |
| Sales CSV/share | `reports.export` in addition to view |
| Purchase Register | `reports.view`; purchase cost remains protected by `purchases.view_cost` |
| Stock valuation / financial reports | `reports.view` + `reports.view_financial` |
| Financial exports | `reports.export` + `reports.view_financial` |
| Product cost columns / product CSV | `products.view_cost` |
| Contact balances | `contacts.view_balance` |
| Commission History | `commissions.manage` |
| My Commission | `commissions.view`, own records only |

Filters never broaden the permitted result set. Exports use the same `ReportFilters` and services as the on-screen report; the shared toolbar forwards the current filters to CSV/Excel/PDF endpoints.

---

## 6. Historical data

- Null `salesman_id`/`cashier_id`/`collected_by_id` remains valid.
- Sales performance places null salesman rows under **Unassigned**.
- Legacy payments without `collected_by_id` are not attributed to a collector and only appear under the unfiltered result.
- No historical attribution is fabricated.

---

## 7. Tests

`tests/Feature/Reports/EmployeeReportingTest.php` covers:

- Salesman, cashier and customer filtering
- Employee grouping and unassigned sales
- Returns deducted from employee and report net sales
- Own-sales restriction when the viewer lacks `sales.view_all`
- Employee-filtered CSV export
- Commission earned/approved/paid/outstanding separation
- Adjustments and void exclusion
- Payment collector/method filtering

Existing report, commission and isolation tests continue to pass; the pre-existing repository baseline failures are unchanged.

---

## 8. Remaining gaps

- There is no separate Returns Report screen; return totals are included in Sales/Employee Performance and the existing return workflow. A dedicated returns register would be a product decision.
- Payment reporting is the existing Payments list with collector/method/date filters; there is no printed payment report/export.
- Financial reports intentionally do not attribute company expenses or profit to a salesman. Only directly attributable sales and their returns appear in employee performance.
- Employee performance currently displays gross/net sales, not cost, margin or profit; those remain protected by financial/cost permissions.
- No employee-level `created_by` performance breakdown was added because creator identity is operational, not sales attribution.
