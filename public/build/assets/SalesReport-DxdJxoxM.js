import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, o as usePage } from "./index.esm-DzyjH29e.js";
import { t as TrendingUp } from "./trending-up-CRrMyRfV.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { g as ShoppingCart, h as UserRound, m as Users, r as formatDate, t as formatCurrency, w as Package } from "./app-FcS__GHb.js";
import { ReportLayout } from "./ReportLayout-rnSJUoCp.js";
import { ReportToolbar } from "./ReportToolbar-DwgfqAUM.js";
import { SummaryCards } from "./SummaryCards-BGuQpwvT.js";
import { n as DateRangeFilter, t as useReportDateRange } from "./useReportDateRange-BnvV0uP0.js";
import { ReportTable } from "./ReportTable-BqZdEFry.js";
import { StatusBadge } from "./StatusBadge-CC0s9xUX.js";
//#region resources/js/Pages/reports/SalesReport.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function SalesReportPage() {
	const { props } = usePage();
	const report = props.report || {
		sales: [],
		meta: null,
		summary: {}
	};
	const sales = report.sales || [];
	const summary = report.summary || {};
	const filters = props.filters || {};
	const employees = props.employees || [];
	const customers = props.customers || [];
	const employeePerformance = props.employee_performance || [];
	const topProductsData = props.top_products || [];
	const customerData = props.customer_sales || [];
	const [showBreakdown, setShowBreakdown] = (0, import_react.useState)(false);
	const range = useReportDateRange("/reports/sales", filters, {
		only: [
			"report",
			"filters",
			"employees",
			"customers",
			"employee_performance",
			"top_products",
			"customer_sales"
		],
		keep: (0, import_react.useMemo)(() => {
			const values = {
				user_id: filters.user_id,
				status: filters.status,
				contact_id: filters.contact_id
			};
			return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null && value !== void 0 && value !== ""));
		}, [
			filters.user_id,
			filters.status,
			filters.contact_id
		])
	});
	const applyFilter = (key, value) => {
		const params = {
			...filters,
			[key]: value || void 0
		};
		router3.get("/reports/sales", params, {
			preserveState: true,
			preserveScroll: true,
			replace: true,
			only: [
				"report",
				"filters",
				"employees",
				"customers",
				"employee_performance",
				"top_products",
				"customer_sales"
			]
		});
	};
	const clearFilters = () => {
		router3.get("/reports/sales", {
			preset: filters.preset || "thisMonth",
			date_from: filters.date_from || "",
			date_to: filters.date_to || ""
		}, {
			preserveState: true,
			preserveScroll: true,
			replace: true,
			only: [
				"report",
				"filters",
				"employees",
				"customers",
				"employee_performance",
				"top_products",
				"customer_sales"
			]
		});
	};
	const hasAttributionFilters = Boolean(filters.user_id || filters.status || filters.contact_id);
	const cards = (0, import_react.useMemo)(() => [
		{
			label: "Transactions",
			value: String(summary.total_sales || 0)
		},
		{
			label: "Gross Sales",
			value: formatCurrency(summary.gross_sales ?? summary.total_revenue ?? 0),
			positive: true
		},
		{
			label: "Discounts",
			value: formatCurrency(summary.total_discount || 0)
		},
		{
			label: "Returns",
			value: formatCurrency(summary.total_returns || 0),
			negative: (summary.total_returns || 0) > 0
		},
		{
			label: "Net Sales",
			value: formatCurrency(summary.net_sales ?? summary.net_revenue ?? 0),
			positive: true
		},
		{
			label: "Collected",
			value: formatCurrency(summary.total_paid || 0)
		},
		{
			label: "Outstanding",
			value: formatCurrency(summary.total_outstanding || 0),
			negative: (summary.total_outstanding || 0) > 0
		},
		{
			label: "Avg Sale",
			value: formatCurrency(summary.average_order || 0)
		}
	], [summary]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ReportLayout, {
		title: "Sales Register",
		subtitle: "All sales transactions with summaries",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingCart, { className: "size-5 text-primary" }),
		toolbar: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportToolbar, {
			csvExportUrl: "/reports/sales/export/csv",
			shareUrl: "/reports/share/sales",
			reportTitle: "Sales Report",
			currentFilters: {
				preset: filters.preset || "thisMonth",
				date_from: filters.date_from || "",
				date_to: filters.date_to || "",
				user_id: filters.user_id ? String(filters.user_id) : "",
				status: filters.status || "",
				contact_id: filters.contact_id ? String(filters.contact_id) : ""
			},
			onPrint: () => window.print()
		}),
		pending: range.pending,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DateRangeFilter, {
				preset: range.preset,
				from: range.from,
				to: range.to,
				onPreset: (p) => range.apply(p),
				onFromChange: range.setFrom,
				onToChange: range.setTo,
				onApplyCustom: () => range.apply("custom", range.from, range.to),
				pending: range.pending
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				"data-print": "hide",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: filters.user_id ?? "",
						onChange: (event) => applyFilter("user_id", event.target.value),
						className: "h-9 rounded-lg border border-input bg-background px-2.5 text-xs",
						"aria-label": "Filter by user",
						title: "Matches sales where this user was salesman, cashier, or creator",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "All Users"
						}), employees.map((employee) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: employee.id,
							children: employee.name
						}, employee.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: filters.status ?? "",
						onChange: (event) => applyFilter("status", event.target.value),
						className: "h-9 rounded-lg border border-input bg-background px-2.5 text-xs",
						"aria-label": "Filter by payment status",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "All payment statuses"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "paid",
								children: "Paid"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "partial",
								children: "Partial"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "unpaid",
								children: "Unpaid"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: filters.contact_id ?? "",
						onChange: (event) => applyFilter("contact_id", event.target.value),
						className: "h-9 rounded-lg border border-input bg-background px-2.5 text-xs",
						"aria-label": "Filter by customer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "All customers"
						}), customers.map((customer) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: customer.id,
							children: customer.name
						}, customer.id))]
					}),
					hasAttributionFilters && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: clearFilters,
						className: "h-9 rounded-lg border border-border px-3 text-xs text-muted-foreground hover:text-foreground",
						children: "Clear filters"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryCards, { cards }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center gap-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setShowBreakdown(!showBreakdown),
					className: cn("inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors", showBreakdown ? "bg-foreground text-background border-foreground" : "bg-background text-muted-foreground border-border hover:text-foreground"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "size-3.5" }), showBreakdown ? "Hide Breakdown" : "Show Breakdown"]
				})
			}),
			showBreakdown && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 mb-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, { className: "size-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider",
							children: "Top Products"
						})]
					}), topProductsData.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportTable, {
						columns: [
							{
								key: "product_name",
								header: "Product",
								render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium",
									children: r.product_name
								}),
								sortable: true,
								sortValue: (r) => r.product_name
							},
							{
								key: "total_qty",
								header: "Qty Sold",
								render: (r) => r.total_qty.toLocaleString(),
								className: "text-right",
								sortable: true,
								sortValue: (r) => r.total_qty
							},
							{
								key: "invoice_count",
								header: "Invoices",
								render: (r) => String(r.invoice_count),
								className: "text-center"
							},
							{
								key: "total_revenue",
								header: "Revenue",
								render: (r) => formatCurrency(r.total_revenue),
								className: "text-right font-semibold",
								sortable: true,
								sortValue: (r) => r.total_revenue
							}
						],
						data: topProductsData,
						keyExtractor: (r) => r.product_name,
						pageSize: 10,
						emptyMessage: "No product data available."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-sm text-muted-foreground py-4 text-center",
						children: "No data — try a wider date range."
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 mb-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider",
							children: "By Customer"
						})]
					}), customerData.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportTable, {
						columns: [
							{
								key: "customer_name",
								header: "Customer",
								render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium",
									children: r.customer_name
								}),
								sortable: true,
								sortValue: (r) => r.customer_name
							},
							{
								key: "invoice_count",
								header: "Invoices",
								render: (r) => String(r.invoice_count),
								className: "text-center"
							},
							{
								key: "total_revenue",
								header: "Revenue",
								render: (r) => formatCurrency(r.total_revenue),
								className: "text-right font-semibold",
								sortable: true,
								sortValue: (r) => r.total_revenue
							},
							{
								key: "total_paid",
								header: "Collected",
								render: (r) => formatCurrency(r.total_paid),
								className: "text-right",
								sortable: true,
								sortValue: (r) => r.total_paid
							}
						],
						data: customerData,
						keyExtractor: (r) => r.customer_name,
						pageSize: 10,
						emptyMessage: "No customer data available."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-sm text-muted-foreground py-4 text-center",
						children: "No data — try a wider date range."
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 mb-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, { className: "size-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider",
							children: "By Employee"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportTable, {
						columns: [
							{
								key: "employee",
								header: "Employee",
								render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium",
									children: r.employee
								}),
								sortable: true,
								sortValue: (r) => r.employee
							},
							{
								key: "transactions",
								header: "Sales",
								render: (r) => String(r.transactions),
								className: "text-right",
								sortable: true,
								sortValue: (r) => r.transactions
							},
							{
								key: "gross_sales",
								header: "Gross Sales",
								render: (r) => formatCurrency(r.gross_sales),
								className: "text-right",
								sortable: true,
								sortValue: (r) => r.gross_sales
							},
							{
								key: "returns",
								header: "Returns",
								render: (r) => formatCurrency(r.returns),
								className: "text-right",
								sortable: true,
								sortValue: (r) => r.returns
							},
							{
								key: "net_sales",
								header: "Net Sales",
								render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold",
									children: formatCurrency(r.net_sales)
								}),
								className: "text-right",
								sortable: true,
								sortValue: (r) => r.net_sales
							},
							{
								key: "average_sale",
								header: "Avg Sale",
								render: (r) => formatCurrency(r.average_sale),
								className: "text-right",
								sortable: true,
								sortValue: (r) => r.average_sale
							}
						],
						data: employeePerformance,
						keyExtractor: (r) => String(r.salesman_id ?? "unassigned"),
						pageSize: 10,
						emptyMessage: "No employee-attributed sales in this period."
					})] })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportTable, {
				columns: [
					{
						key: "invoice_number",
						header: "Invoice",
						render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium font-mono text-xs",
							children: r.invoice_number
						}),
						sortable: true,
						sortValue: (r) => r.invoice_number
					},
					{
						key: "date",
						header: "Date",
						render: (r) => formatDate(r.date),
						sortable: true
					},
					{
						key: "customer",
						header: "Customer",
						render: (r) => r.customer?.name || r.customer_name || "Walk-in",
						sortable: true,
						sortValue: (r) => r.customer?.name || r.customer_name || ""
					},
					{
						key: "salesman",
						header: "Salesman",
						render: (r) => r.salesman?.name || "Unassigned"
					},
					{
						key: "cashier",
						header: "Cashier",
						render: (r) => r.cashier?.name || "Unassigned"
					},
					{
						key: "grand_total",
						header: "Total",
						render: (r) => formatCurrency(r.grand_total),
						className: "text-right font-semibold",
						sortable: true,
						sortValue: (r) => r.grand_total
					},
					{
						key: "amount_paid",
						header: "Collected",
						render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-emerald-600",
							children: formatCurrency(r.amount_paid)
						}),
						className: "text-right",
						sortable: true,
						sortValue: (r) => r.amount_paid
					},
					{
						key: "outstanding_balance",
						header: "Outstanding",
						render: (r) => formatCurrency(r.outstanding_balance),
						className: "text-right",
						sortable: true,
						sortValue: (r) => r.outstanding_balance
					},
					{
						key: "payment_status",
						header: "Status",
						render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBadge, { status: r.payment_status })
					}
				],
				data: sales,
				keyExtractor: (r) => String(r.id),
				pageSize: 25,
				searchable: true,
				searchPlaceholder: "Search by invoice or customer...",
				onSearch: (data, q) => data.filter((r) => r.invoice_number.toLowerCase().includes(q) || (r.customer?.name || r.customer_name || "").toLowerCase().includes(q)),
				emptyMessage: "No sales found in this date range."
			})
		]
	});
}
//#endregion
export { SalesReportPage as default };
