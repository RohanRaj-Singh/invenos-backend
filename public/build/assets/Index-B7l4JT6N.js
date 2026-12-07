import { n as Link_default, o as usePage, t as Head_default } from "./index.esm-DzyjH29e.js";
import { t as ArrowRight } from "./arrow-right-BaJB_osx.js";
import { t as Send } from "./send-B9QCD6RX.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { n as buttonVariants } from "./button-D8kES4Q5.js";
import { C as Plus, f as useAuth } from "./app-FcS__GHb.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
//#region resources/js/Pages/warehouse/Transfers/Index.tsx
var import_jsx_runtime = require_jsx_runtime();
var statusLabel = {
	sent: "Waiting for confirmation",
	confirmed: "Confirmed",
	cancelled: "Reversed"
};
var warehouseFilters = [
	{
		value: "",
		label: "All"
	},
	{
		value: "sent",
		label: "Waiting for confirmation"
	},
	{
		value: "confirmed",
		label: "Confirmed"
	},
	{
		value: "cancelled",
		label: "Reversed"
	}
];
function TransfersIndexPage() {
	const { props } = usePage();
	const { can } = useAuth();
	const company = props.company;
	const rows = props.transfers?.data ?? [];
	const activeFilter = props.filters?.status ?? "";
	const isWarehouse = company?.business_type === "warehouse";
	const canCreate = isWarehouse && can("warehouse", "transfers.create");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: isWarehouse ? "Transfers" : "Received Stock" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-5xl space-y-4 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight",
					children: isWarehouse ? "Transfers" : "Received Stock"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-sm text-muted-foreground",
					children: isWarehouse ? "Send stock to retail companies. Inventory moves immediately." : "Stock sent to you by a warehouse."
				})] }), canCreate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
					href: "/transfers/create",
					className: buttonVariants({ size: "default" }) + " gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), " Send stock"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap gap-1.5",
				children: warehouseFilters.map((filter) => {
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
						href: filter.value ? `/transfers?status=${filter.value}` : "/transfers",
						className: cn("rounded-full border px-3 py-1.5 text-xs font-medium transition-colors", activeFilter === filter.value ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground"),
						children: filter.label
					}, filter.value || "all");
				})
			}),
			rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "px-6 py-10 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto flex size-10 items-center justify-center rounded-xl bg-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "size-4 text-muted-foreground" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-3 text-sm font-semibold",
						children: isWarehouse ? "No transfers here" : "No stock received yet"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mx-auto mt-1 max-w-md text-sm text-muted-foreground",
						children: activeFilter ? "Try another filter." : isWarehouse ? "Send stock to a retail company when you are ready." : "Stock sent to this company will appear here."
					}),
					isWarehouse && !activeFilter && canCreate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
						href: "/transfers/create",
						className: buttonVariants({ size: "default" }) + " mt-4 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), " Send stock"]
					})
				]
			}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2",
				children: rows.map((transfer) => {
					const counterpart = isWarehouse ? transfer.destination : transfer.source;
					const date = transfer.dispatched_at ?? transfer.created_at;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
						href: `/transfers/${transfer.id}`,
						className: "block",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							size: "sm",
							className: "transition-colors hover:border-ring",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
								className: "flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono text-sm font-semibold",
												children: transfer.transfer_number
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusBadge, { status: transfer.status })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 truncate text-sm",
											children: [
												isWarehouse ? "To " : "From ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-medium",
													children: counterpart?.name
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-muted-foreground",
													children: [" · ", counterpart?.code]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 text-xs text-muted-foreground",
											children: [
												transfer.product_count,
												" ",
												transfer.product_count === 1 ? "product" : "products",
												Array.isArray(transfer.stock_unit_summary) && transfer.stock_unit_summary.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [" · ", transfer.stock_unit_summary.join(" · ")] }),
												" · ",
												new Date(date).toLocaleDateString()
											]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3 text-right",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-medium tabular-nums",
										children: Number(transfer.total_transfer_value ?? 0).toLocaleString(void 0, { minimumFractionDigits: 2 })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4 text-muted-foreground" })]
								})]
							})
						})
					}, transfer.id);
				})
			}),
			props.transfers?.last_page > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					"Page ",
					props.transfers.current_page,
					" of ",
					props.transfers.last_page
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-2",
					children: [props.transfers.current_page > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
						href: `/transfers?page=${props.transfers.current_page - 1}${activeFilter ? `&status=${activeFilter}` : ""}`,
						className: buttonVariants({
							variant: "outline",
							size: "sm"
						}),
						children: "Previous"
					}), props.transfers.current_page < props.transfers.last_page && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
						href: `/transfers?page=${props.transfers.current_page + 1}${activeFilter ? `&status=${activeFilter}` : ""}`,
						className: buttonVariants({
							variant: "outline",
							size: "sm"
						}),
						children: "Next"
					})]
				})]
			})
		]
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
export { TransfersIndexPage as default };
