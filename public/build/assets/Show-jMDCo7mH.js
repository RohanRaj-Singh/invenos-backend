import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, o as usePage } from "./index.esm-C1Lufhkg.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as Factory } from "./factory-C8nNxyyz.js";
import { t as History } from "./history-CAJMi7RW.js";
import { t as RotateCcw } from "./rotate-ccw-DB3zy8KA.js";
import { t as ShieldAlert } from "./shield-alert-DWM_zc33.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, r as DialogDescription, t as Dialog } from "./dialog-B8MYY4ET.js";
import { i as formatDate, n as formatCurrency } from "./app-DknjJDlO.js";
import { i as CardTitle, n as CardContent, r as CardHeader, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
import { t as usePermission } from "./PermissionGuard-C7Og6rNm.js";
//#region resources/js/Pages/warehouse/Production/Show.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ProductionShow() {
	const { props } = usePage();
	const entry = props.entry;
	const canReverse = usePermission("warehouse", "production.reverse");
	const [open, setOpen] = (0, import_react.useState)(false);
	const [reason, setReason] = (0, import_react.useState)("");
	const [processing, setProcessing] = (0, import_react.useState)(false);
	const reverse = () => {
		setProcessing(true);
		router3.post(`/warehouse/production/${entry.id}/reverse`, { reason }, {
			preserveScroll: true,
			onSuccess: () => {
				setOpen(false);
				setReason("");
			},
			onFinish: () => setProcessing(false)
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-4xl space-y-5 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				size: "sm",
				className: "-ml-2 gap-1.5",
				onClick: () => router3.visit("/warehouse/production"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), " Back to Production"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Factory, { className: "size-5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-xl font-semibold tracking-tight",
								children: entry.entry_number
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
								variant: "outline",
								className: cn("text-[10px]", entry.status === "reversed" ? "border-red-200 text-red-600" : "border-emerald-200 text-emerald-600"),
								children: entry.status
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 text-sm text-muted-foreground",
							children: [
								entry.product?.name,
								" · ",
								entry.product?.sku
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: [
								formatDate(entry.production_date),
								" · created by ",
								entry.created_by || "—"
							]
						})
					] })]
				}), entry.status === "posted" && canReverse && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					className: "gap-1.5 border-red-200 text-red-600 hover:bg-red-50",
					onClick: () => setOpen(true),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-4" }), " Reverse entry"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Value, {
						label: "Stock quantity",
						value: `${entry.quantity.toLocaleString()} ${entry.stock_unit_name ?? ""}`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Value, {
						label: "Stock unit cost",
						value: formatCurrency(entry.unit_cost)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Value, {
						label: "Total cost",
						value: formatCurrency(entry.total_cost)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Value, {
						label: "Inventory ref",
						value: entry.inventory_reference || (entry.inventory_transaction_id ? `#${entry.inventory_transaction_id}` : "—"),
						mono: true
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
				className: "text-sm",
				children: "Cost breakdown"
			}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "divide-y divide-border",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CostRow, {
						label: "Base production cost",
						value: entry.base_cost
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CostRow, {
						label: "Packaging cost",
						value: entry.packaging_cost
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CostRow, {
						label: "Labour cost",
						value: entry.labour_cost
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CostRow, {
						label: "Other cost",
						value: entry.other_cost
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between pt-3 text-sm font-bold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "tabular-nums",
							children: formatCurrency(entry.total_cost)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between pt-3 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-muted-foreground",
							children: [
								"Per stock unit (",
								entry.quantity.toLocaleString(),
								" ",
								entry.stock_unit_name,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold tabular-nums",
							children: formatCurrency(entry.unit_cost)
						})]
					}),
					entry.entered_quantity != null && entry.conversion_factor !== 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between pt-2 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-muted-foreground",
							children: [
								"Per entered unit (",
								entry.entered_quantity.toLocaleString(),
								" ",
								entry.entered_unit_name,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold tabular-nums",
							children: formatCurrency(entry.cost_per_entered_unit ?? 0)
						})]
					})
				]
			})] }),
			entry.entered_quantity != null && entry.conversion_factor !== 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
				className: "text-sm",
				children: "Entered quantity"
			}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "text-sm text-muted-foreground",
				children: [
					entry.entered_quantity.toLocaleString(),
					" ",
					entry.entered_unit_name,
					" =",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
						className: "text-foreground",
						children: [
							entry.quantity.toLocaleString(),
							" ",
							entry.stock_unit_name
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "ml-2 text-xs",
						children: [
							"(1 ",
							entry.entered_unit_name,
							" = ",
							entry.conversion_factor?.toLocaleString(),
							" ",
							entry.stock_unit_name,
							")"
						]
					})
				]
			})] }),
			entry.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
				className: "text-sm",
				children: "Notes"
			}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: entry.notes
			}) })] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, {
				className: "flex items-center gap-2 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(History, { className: "size-4" }), " Lifecycle"]
			}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timeline, {
					label: "Posted",
					date: entry.posted_at || entry.created_at,
					description: "Production stock received through Inventory."
				}), entry.status === "reversed" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timeline, {
					label: "Reversed",
					date: entry.reversed_at,
					description: `${entry.reversed_by || "User"}${entry.reverse_reason ? ` — ${entry.reverse_reason}` : ""}`,
					danger: true
				})]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 font-semibold",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "size-3.5" }), " Reversal safety"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1",
					children: "A production receipt can only be reversed while the produced stock remains untouched by later inventory movements. Sold, adjusted or otherwise moved stock blocks reversal."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open,
				onOpenChange: setOpen,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Reverse production entry?" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: "Inventory will restore the pre-production average cost only if no later stock movement exists for this product." })] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-xs font-medium text-muted-foreground",
								children: "Reason"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								value: reason,
								onChange: (event) => setReason(event.target.value),
								rows: 3,
								placeholder: "Reason for reversal",
								className: "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								onClick: () => setOpen(false),
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "destructive",
								onClick: reverse,
								disabled: processing,
								className: "gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-4" }),
									" ",
									processing ? "Reversing…" : "Reverse entry"
								]
							})]
						})
					]
				})
			})
		]
	});
}
function Value({ label, value, mono }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		size: "sm",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
			className: "p-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "text-[10px] uppercase tracking-wider text-muted-foreground",
				children: label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: cn("mt-1 text-sm font-bold", mono && "font-mono text-xs"),
				children: value
			})]
		})
	});
}
function CostRow({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center justify-between py-2.5 text-sm",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted-foreground",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "tabular-nums",
			children: formatCurrency(value)
		})]
	});
}
function Timeline({ label, date, description, danger }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("mt-1 size-2 shrink-0 rounded-full", danger ? "bg-red-500" : "bg-emerald-500") }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-sm font-medium",
					children: label
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-xs text-muted-foreground",
					children: description
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "shrink-0 text-xs text-muted-foreground",
				children: date ? formatDate(date.slice(0, 10)) : "—"
			})
		]
	});
}
//#endregion
export { ProductionShow as default };
