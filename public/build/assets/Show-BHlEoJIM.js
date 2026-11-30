import { i as router3, n as Link_default, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as Check } from "./check-BFfFFZZu.js";
import { t as RotateCcw } from "./rotate-ccw-DB3zy8KA.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
//#region resources/js/Pages/warehouse/Transfers/Show.tsx
var import_jsx_runtime = require_jsx_runtime();
var statusLabel = {
	sent: "Waiting for confirmation",
	confirmed: "Confirmed",
	cancelled: "Reversed"
};
function TransferShowPage({ transfer, can }) {
	const isReceiver = can.confirm || transfer.confirmed_at !== null;
	const totalValue = transfer.items.reduce((sum, item) => sum + item.quantity * (item.transfer_unit_cost ?? 0), 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: `Transfer ${transfer.transfer_number}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-4xl space-y-4 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
				href: "/transfers",
				className: "inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), " Back to transfers"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-mono text-lg font-semibold tracking-tight sm:text-xl",
								children: transfer.transfer_number
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBadge, { status: transfer.status })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 text-sm",
							children: [isReceiver ? "From " : "To ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium",
								children: isReceiver ? transfer.source.name : transfer.destination.name
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-0.5 text-xs text-muted-foreground",
							children: [transfer.sent_at ? `Sent ${new Date(transfer.sent_at).toLocaleString()}` : `Created ${new Date(transfer.created_at).toLocaleDateString()}`, transfer.created_by ? ` · by ${transfer.created_by}` : ""]
						}),
						transfer.confirmed_at && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-0.5 text-xs text-muted-foreground",
							children: [
								"Confirmed ",
								new Date(transfer.confirmed_at).toLocaleString(),
								transfer.confirmed_by ? ` by ${transfer.confirmed_by}` : ""
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap gap-2",
					children: [can.confirm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						className: "gap-1.5",
						onClick: () => router3.post(`/transfers/${transfer.id}/confirm`, {}, { preserveScroll: true }),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }), " Confirm stock"]
					}), can.cancel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						className: "gap-1.5 text-red-600",
						onClick: () => {
							const reason = window.prompt("Reason for reversing this transfer?");
							if (reason) router3.post(`/transfers/${transfer.id}/cancel`, { reason }, { preserveScroll: true });
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-4" }), " Reverse"]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				size: "sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "grid grid-cols-3 gap-3 p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
							label: "Products",
							value: transfer.items.length.toLocaleString()
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
							label: "Quantity",
							value: quantitySummary(transfer.items)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Metric, {
							label: "Value",
							value: (transfer.total_transfer_value ?? totalValue).toLocaleString(void 0, { minimumFractionDigits: 2 })
						})
					]
				})
			}),
			transfer.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				size: "sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
					className: "p-3 text-sm text-muted-foreground",
					children: transfer.notes
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2",
				children: transfer.items.map((item) => {
					const converted = item.destination_unit_name && item.destination_unit_name !== item.stock_unit_name && item.destination_unit_factor !== null;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						size: "sm",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
							className: "flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "truncate text-sm font-medium",
										children: item.product_name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground",
										children: item.source_sku
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-muted-foreground",
										children: [
											"Sent ",
											item.entered_unit_name ? `${formatQuantity(item.entered_quantity ?? item.quantity)} ${item.entered_unit_name}` : `${item.quantity.toLocaleString()} ${item.stock_unit_name}`,
											item.conversion_factor !== null && item.conversion_factor !== 1 && ` = ${formatQuantity(item.quantity)} ${item.stock_unit_name}`
										]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col items-start gap-0.5 text-sm sm:items-end",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "tabular-nums",
										children: [
											formatQuantity(item.quantity),
											" ",
											item.stock_unit_name
										]
									}),
									converted && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs text-muted-foreground",
										children: [
											"Received as ",
											formatQuantity(item.destination_quantity),
											" ",
											item.destination_unit_name
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs tabular-nums text-muted-foreground",
										children: item.transfer_unit_cost != null ? `${Number(item.transfer_unit_cost).toLocaleString()} per ${item.stock_unit_name}` : "—"
									})
								]
							})]
						})
					}, item.id);
				})
			}),
			transfer.cancellation && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-semibold",
					children: "Reversed"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-sm text-muted-foreground",
					children: [
						transfer.cancellation.reason,
						" · ",
						new Date(transfer.cancellation.cancelled_at).toLocaleString()
					]
				})]
			}) })
		]
	})] });
}
function formatQuantity(value) {
	return Number(value).toLocaleString(void 0, { maximumFractionDigits: 4 });
}
/** Different units cannot be added together, so total per unit instead. */
function quantitySummary(items) {
	const totals = /* @__PURE__ */ new Map();
	items.forEach((item) => {
		const unit = item.stock_unit_name;
		totals.set(unit, (totals.get(unit) ?? 0) + item.quantity);
	});
	return Array.from(totals.entries()).map(([unit, quantity]) => `${formatQuantity(quantity)} ${unit}`).join(" · ");
}
function Metric({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-[10px] uppercase tracking-wide text-muted-foreground",
		children: label
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "mt-0.5 text-sm font-semibold tabular-nums",
		children: value
	})] });
}
function StatusBadge({ status }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
		variant: "outline",
		className: cn("text-[10px]", status === "confirmed" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : status === "cancelled" ? "border-red-200 bg-red-50 text-red-700" : "border-blue-200 bg-blue-50 text-blue-700"),
		children: statusLabel[status] ?? status
	});
}
//#endregion
export { TransferShowPage as default };
