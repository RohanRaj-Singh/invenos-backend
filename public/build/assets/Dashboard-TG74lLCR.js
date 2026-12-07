import { i as router3, o as usePage } from "./index.esm-DzyjH29e.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { a as DataTable, c as MetricStrip, i as ActionRequired, n as CategoryBarChart, o as Section, r as RevenueTrendChart, s as SectionLink, t as DateRangeControl } from "./DateRangeControl-AJg_Rtt1.js";
import { C as Plus, r as formatDate, t as formatCurrency, w as Package } from "./app-FcS__GHb.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var PackageSearch = createLucideIcon("package-search", [
	["path", {
		d: "M12 22V12",
		key: "d0xqtd"
	}],
	["path", {
		d: "M20.27 18.27 22 20",
		key: "er2am"
	}],
	["path", {
		d: "M21 10.498V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l.98-.559",
		key: "tok1h1"
	}],
	["path", {
		d: "M3.29 7 12 12l8.71-5",
		key: "19ckod"
	}],
	["path", {
		d: "m7.5 4.27 8.997 5.148",
		key: "9yrvtv"
	}],
	["circle", {
		cx: "18.5",
		cy: "16.5",
		r: "2.5",
		key: "ke13xx"
	}]
]);
//#endregion
//#region resources/js/Pages/warehouse/Dashboard.tsx
var import_jsx_runtime = require_jsx_runtime();
function WarehouseDashboard() {
	const { props } = usePage();
	const { period, summary, by_category, movementTrend, low_stock, recent_movements, recent_adjustments, recent_purchases, can_view_financial, showMovementChart, showCategoryChart, can_purchase, can_adjust, can_produce, transfer_summary } = props;
	const periodLabel = period.from === period.to ? formatDate(period.from) : `${formatDate(period.from)} – ${formatDate(period.to)}`;
	const kpis = [
		{
			label: "Products",
			value: (summary?.total_products ?? 0).toLocaleString()
		},
		{
			label: "Stock units",
			value: (summary?.total_stock ?? 0).toLocaleString()
		},
		{
			label: "Low stock",
			value: (summary?.low_stock ?? 0).toLocaleString(),
			tone: (summary?.low_stock ?? 0) > 0 ? "warning" : "default"
		},
		{
			label: "Out of stock",
			value: (summary?.out_of_stock ?? 0).toLocaleString(),
			tone: (summary?.out_of_stock ?? 0) > 0 ? "negative" : "default"
		}
	];
	if (can_view_financial) kpis.push({
		label: "Stock value",
		value: formatCurrency(summary?.total_value ?? 0),
		hint: "At cost"
	});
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
	const purchaseColumns = [
		{
			key: "supplier",
			header: "Supplier",
			render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "block max-w-[150px] truncate text-xs font-medium text-foreground",
				children: row.supplier_name
			})
		},
		{
			key: "ref",
			header: "Reference",
			hideOnMobile: true,
			render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono text-xs text-muted-foreground",
				children: row.invoice_ref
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
			header: "Amount",
			numeric: true,
			render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs font-medium text-foreground",
				children: formatCurrency(row.total_amount)
			})
		}
	];
	const movements = [...recent_movements, ...recent_adjustments];
	const movementColumns = [
		{
			key: "product",
			header: "Product",
			render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "block max-w-[160px] truncate text-xs text-foreground",
				children: row.product?.name ?? "—"
			})
		},
		{
			key: "type",
			header: "Type",
			hideOnMobile: true,
			render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
				variant: "outline",
				className: "text-[10px]",
				children: row.type
			})
		},
		{
			key: "qty",
			header: "Qty",
			numeric: true,
			render: (row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: cn("text-xs font-medium", Number(row.quantity) < 0 ? "text-red-600" : "text-emerald-600"),
				children: [Number(row.quantity) > 0 ? "+" : "", Number(row.quantity).toLocaleString()]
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
		}
	];
	const actionItems = [
		low_stock.length > 0 ? {
			label: "Products at or below minimum stock",
			href: "/inventory",
			count: low_stock.length,
			tone: "warning"
		} : null,
		(summary?.out_of_stock ?? 0) > 0 ? {
			label: "Products completely out of stock",
			href: "/inventory",
			count: summary.out_of_stock,
			tone: "negative"
		} : null,
		(summary?.negative_stock ?? 0) > 0 ? {
			label: "Products with negative stock",
			href: "/warehouse/adjustments",
			count: summary.negative_stock,
			tone: "negative"
		} : null,
		transfer_summary && Number(transfer_summary.incoming ?? 0) > 0 ? {
			label: "Incoming transfers to confirm",
			href: "/transfers",
			count: Number(transfer_summary.incoming),
			tone: "warning"
		} : null
	].filter(Boolean);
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
							className: "text-lg font-semibold tracking-tight text-foreground sm:text-xl",
							children: "Warehouse"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
							variant: "secondary",
							className: "shrink-0 text-[10px]",
							children: "Warehouse"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-muted-foreground",
						children: periodLabel
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-1.5",
					children: [
						can_adjust && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							className: "h-8 gap-1.5",
							onClick: () => router3.visit("/warehouse/adjustments"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, { className: "size-3.5" }), " Adjust stock"]
						}),
						can_purchase && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							className: "h-8 gap-1.5",
							onClick: () => router3.visit("/purchases/new"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" }), " New purchase"]
						}),
						can_produce && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							className: "h-8 gap-1.5",
							onClick: () => router3.visit("/warehouse/production"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PackageSearch, { className: "size-3.5" }), " Production"]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 border-y border-border py-1.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DateRangeControl, {
					period,
					url: "/warehouse"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionLink, {
					href: "/warehouse/reports",
					children: "Inventory history"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MetricStrip, { metrics: kpis }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActionRequired, { items: actionItems }),
			(showMovementChart || showCategoryChart) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: cn("grid gap-4", showMovementChart && showCategoryChart ? "lg:grid-cols-2" : "grid-cols-1"),
				children: [showMovementChart && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Stock in / out",
					bodyClassName: "p-2 sm:p-3",
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionLink, {
						href: "/warehouse/reports",
						children: "Details"
					}),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RevenueTrendChart, {
						data: movementTrend.map((row) => ({
							date: row.date,
							sales: row.in,
							purchases: row.out
						})),
						showPurchases: true
					})
				}), showCategoryChart && by_category.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Stock value by category",
					bodyClassName: "p-2 sm:p-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CategoryBarChart, { data: by_category })
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-4 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Low stock",
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionLink, {
						href: "/inventory",
						children: "Inventory"
					}),
					bodyClassName: "px-4 pb-2 pt-1",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
						columns: lowStockColumns,
						rows: low_stock,
						rowKey: (row) => row.id,
						rowHref: (row) => `/inventory/product/${row.id}`,
						empty: "All products are above their minimum stock."
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Recent purchases",
					action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionLink, {
						href: "/purchases",
						children: "All purchases"
					}),
					bodyClassName: "px-4 pb-2 pt-1",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
						columns: purchaseColumns,
						rows: recent_purchases,
						rowKey: (row) => row.id,
						rowHref: (row) => `/purchases/${row.id}`,
						empty: "No purchases recorded yet."
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Recent stock movements",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SectionLink, {
					href: "/warehouse/reports",
					children: "All movements"
				}),
				bodyClassName: "px-4 pb-2 pt-1",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
					columns: movementColumns,
					rows: movements.slice(0, 8),
					rowKey: (row) => `${row.id}-${row.type}`,
					empty: "No stock movements recorded yet."
				})
			})
		]
	});
}
//#endregion
export { WarehouseDashboard as default };
