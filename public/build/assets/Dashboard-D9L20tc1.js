import { i as router3, o as usePage } from "./index.esm-C1Lufhkg.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { a as DataTable, c as MetricStrip, i as ActionRequired, n as CategoryBarChart, o as Section, r as RevenueTrendChart, s as SectionLink, t as DateRangeControl } from "./DateRangeControl-Ie4a8a2o.js";
import { S as Plus, d as useAuth, f as Wallet, g as ShoppingBag, i as formatDate, n as formatCurrency } from "./app-CUDX3wc4.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
//#region resources/js/Pages/dashboard/Dashboard.tsx
var import_jsx_runtime = require_jsx_runtime();
var statusTone = {
	paid: "text-emerald-600 dark:text-emerald-400",
	partial: "text-amber-600 dark:text-amber-400",
	unpaid: "text-red-600 dark:text-red-400"
};
function DashboardPage() {
	const { props } = usePage();
	const { period, metrics, inventory, receivables, trend, paymentMix, lowStock, transferSummary, canViewFinancial, showPaymentMix, showPurchasesLine } = props;
	const auth = useAuth();
	const companyName = props.company?.name ?? "Invenos";
	const periodLabel = period.from === period.to ? formatDate(period.from) : `${formatDate(period.from)} – ${formatDate(period.to)}`;
	const kpis = [{
		label: "Sales",
		value: formatCurrency(metrics?.today_sales ?? 0),
		hint: periodLabel
	}, {
		label: "Returns",
		value: formatCurrency(metrics?.today_returns ?? 0),
		hint: "In this period"
	}];
	if (canViewFinancial) kpis.push({
		label: "Purchases",
		value: formatCurrency(metrics?.today_purchases ?? 0)
	}, {
		label: "Expenses",
		value: formatCurrency(metrics?.today_expenses ?? 0)
	}, {
		label: "Receivables",
		value: formatCurrency(receivables ?? 0),
		tone: (receivables ?? 0) > 0 ? "warning" : "default",
		hint: "Outstanding from customers"
	});
	else kpis.push({
		label: "Low stock",
		value: String(metrics?.low_stock_items ?? 0)
	});
	const saleColumns = [
		{
			key: "invoice",
			header: "Invoice",
			render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono text-xs text-foreground",
				children: row.invoice_number
			})
		},
		{
			key: "customer",
			header: "Customer",
			render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "block max-w-[150px] truncate text-xs text-foreground",
				children: row.customer_name || "Walk-in"
			})
		},
		{
			key: "date",
			header: "Date",
			hideOnMobile: true,
			render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: formatDate(row.date)
			})
		},
		{
			key: "total",
			header: "Total",
			numeric: true,
			render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs font-medium text-foreground",
				children: formatCurrency(row.grand_total)
			})
		},
		{
			key: "status",
			header: "Status",
			hideOnMobile: true,
			render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: cn("text-xs capitalize", statusTone[row.payment_status] ?? "text-muted-foreground"),
				children: row.payment_status
			})
		}
	];
	const lowStockColumns = [{
		key: "product",
		header: "Product",
		render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "max-w-[170px] truncate text-xs font-medium text-foreground",
				children: row.name
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "font-mono text-[10px] text-muted-foreground",
				children: row.sku
			})]
		})
	}, {
		key: "stock",
		header: "In stock",
		numeric: true,
		render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: cn("text-xs font-medium", row.stock_quantity <= 0 ? "text-red-600" : "text-amber-600"),
			children: [
				row.stock_quantity,
				" ",
				row.base_unit_name || "units"
			]
		})
	}];
	const actionItems = [lowStock.length > 0 ? {
		label: "Products at or below minimum stock",
		href: "/inventory",
		count: lowStock.length,
		tone: "warning"
	} : null, transferSummary && Number(transferSummary.sent ?? 0) > 0 ? {
		label: "Incoming transfers awaiting confirmation",
		href: "/transfers",
		count: Number(transferSummary.sent),
		tone: "warning"
	} : null].filter(Boolean);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-7xl space-y-4 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "truncate text-lg font-semibold tracking-tight text-foreground sm:text-xl",
							children: companyName
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
							variant: "secondary",
							className: "shrink-0 text-[10px]",
							children: "Retail"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-muted-foreground",
						children: periodLabel
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [
						auth.can("sales", "create") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							className: "h-8 gap-1.5",
							onClick: () => router3.visit("/sales/pos"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" }), " New sale"]
						}),
						auth.can("purchases", "create") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							className: "h-8 gap-1.5",
							onClick: () => router3.visit("/purchases/new"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, { className: "size-3.5" }), " Purchase"]
						}),
						auth.canManageCatalog && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							className: "h-8 gap-1.5",
							onClick: () => router3.visit("/inventory/add"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" }), " Product"]
						}),
						auth.can("expenses", "create") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							className: "h-8 gap-1.5",
							onClick: () => router3.visit("/expenses/new"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "size-3.5" }), " Expense"]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 border-y border-border py-1.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DateRangeControl, {
					period,
					url: "/"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionLink, {
					href: "/reports",
					children: "Reports"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricStrip, { metrics: kpis }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActionRequired, { items: actionItems }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: cn("grid gap-4", showPaymentMix ? "lg:grid-cols-3" : "grid-cols-1"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Revenue",
					className: showPaymentMix ? "lg:col-span-2" : void 0,
					bodyClassName: "p-2 sm:p-3",
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionLink, {
						href: "/reports/sales",
						children: "Sales report"
					}),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RevenueTrendChart, {
						data: trend,
						showPurchases: showPurchasesLine
					})
				}), showPaymentMix && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Collected by method",
					bodyClassName: "p-2 sm:p-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CategoryBarChart, { data: paymentMix })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Recent sales",
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionLink, {
						href: "/sales",
						children: "All sales"
					}),
					bodyClassName: "px-4 pb-2 pt-1",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
						columns: saleColumns,
						rows: metrics?.recent_sales ?? [],
						rowKey: (row) => row.id,
						rowHref: (row) => `/sales/${row.id}`,
						empty: "No sales in this period."
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Low stock",
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionLink, {
						href: "/inventory",
						children: "Inventory"
					}),
					bodyClassName: "px-4 pb-2 pt-1",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
						columns: lowStockColumns,
						rows: lowStock,
						rowKey: (row) => row.id,
						rowHref: (row) => `/inventory/product/${row.id}`,
						empty: "All products are above their minimum stock."
					})
				})]
			}),
			inventory && inventory.by_category.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: `Stock value by category · ${formatCurrency(inventory.total_value)}`,
				bodyClassName: "p-2 sm:p-3",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionLink, {
					href: "/reports/stock",
					children: "Stock report"
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CategoryBarChart, { data: inventory.by_category })
			})
		]
	});
}
//#endregion
export { DashboardPage as default };
