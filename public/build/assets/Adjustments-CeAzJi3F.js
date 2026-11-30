import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, n as Link_default, o as usePage } from "./index.esm-C1Lufhkg.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as ArrowRight } from "./arrow-right-BaJB_osx.js";
import { t as ClipboardList } from "./clipboard-list-vYbzP_6F.js";
import { t as Save } from "./save-D4S_dtxM.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { C as Package, i as formatDate, n as formatCurrency } from "./app-CUDX3wc4.js";
import { i as CardTitle, n as CardContent, r as CardHeader, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
//#region resources/js/Pages/warehouse/Adjustments.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var REASONS = [
	{
		value: "physical_count",
		label: "Physical count"
	},
	{
		value: "damaged",
		label: "Damaged stock"
	},
	{
		value: "lost",
		label: "Lost stock"
	},
	{
		value: "found",
		label: "Found stock"
	},
	{
		value: "opening_correction",
		label: "Opening correction"
	},
	{
		value: "other",
		label: "Other"
	}
];
function createRequestKey() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
	return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
function WarehouseAdjustments() {
	const { props } = usePage();
	const products = props.products ?? [];
	const recent = props.recent ?? [];
	const positiveAdjustmentValuation = props.positiveAdjustmentValuation ?? "average";
	const [productId, setProductId] = (0, import_react.useState)("");
	const [reason, setReason] = (0, import_react.useState)("physical_count");
	const [direction, setDirection] = (0, import_react.useState)("add");
	const [quantity, setQuantity] = (0, import_react.useState)("");
	const [unitKey, setUnitKey] = (0, import_react.useState)("base");
	const [unitCost, setUnitCost] = (0, import_react.useState)("");
	const [notes, setNotes] = (0, import_react.useState)("");
	const [idempotencyKey, setIdempotencyKey] = (0, import_react.useState)(createRequestKey);
	const [processing, setProcessing] = (0, import_react.useState)(false);
	const product = (0, import_react.useMemo)(() => products.find((item) => String(item.id) === productId) ?? null, [products, productId]);
	const parsedQuantity = Number(quantity) || 0;
	const selectedUnit = (product?.units ?? []).find((item) => item.unit_key === unitKey) ?? (product?.units ?? []).find((item) => item.unit_key === "base") ?? null;
	const stockQuantity = selectedUnit ? Math.round(parsedQuantity * selectedUnit.factor * 100) / 100 : 0;
	const isLoss = ["damaged", "lost"].includes(reason);
	const isPositiveAdd = direction === "add" && !isLoss;
	const resultingStock = product ? product.stock_quantity + (direction === "remove" ? -stockQuantity : stockQuantity) : 0;
	const valuationPreview = !product || !isPositiveAdd ? null : positiveAdjustmentValuation === "enter_cost" ? Number(unitCost) > 0 ? stockQuantity * Number(unitCost) : null : positiveAdjustmentValuation === "uncosted" ? "pending" : product.average_cost != null ? stockQuantity * product.average_cost : "pending";
	const submit = (event) => {
		event.preventDefault();
		if (!product || parsedQuantity <= 0 || stockQuantity <= 0) return;
		setProcessing(true);
		router3.post("/warehouse/adjustments", {
			product_id: product.id,
			reason,
			direction,
			quantity: parsedQuantity,
			unit_key: unitKey,
			unit_cost: isPositiveAdd && positiveAdjustmentValuation === "enter_cost" ? Number(unitCost) : void 0,
			notes,
			idempotency_key: idempotencyKey
		}, {
			preserveScroll: true,
			onSuccess: () => {
				setProductId("");
				setQuantity("");
				setUnitKey("base");
				setUnitCost("");
				setNotes("");
				setIdempotencyKey(createRequestKey());
			},
			onFinish: () => setProcessing(false)
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-5xl space-y-5 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				size: "sm",
				className: "-ml-2 gap-1.5",
				onClick: () => router3.visit("/warehouse"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), " Back to Warehouse"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, { className: "size-5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight",
					children: "Stock adjustments"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-sm text-muted-foreground",
					children: "Every adjustment is recorded in the company inventory ledger."
				})] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("form", {
				onSubmit: submit,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
					className: "text-sm",
					children: "New adjustment"
				}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Product",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: productId,
								onChange: (event) => {
									setProductId(event.target.value);
									setUnitKey("base");
								},
								className: "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Select a product"
								}), products.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: item.id,
									children: [
										item.name,
										" · ",
										item.sku
									]
								}, item.id))]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg border border-border bg-muted/30 px-3 py-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[11px] uppercase tracking-wider text-muted-foreground",
								children: "Current stock"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-0.5 text-lg font-bold tabular-nums",
								children: product ? `${product.stock_quantity.toLocaleString()} ${product.base_unit_name}` : "—"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Direction",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setDirection("add"),
									className: cn("h-10 flex-1 rounded-lg border text-sm font-medium", direction === "add" ? "border-emerald-500 bg-emerald-500 text-white" : "border-border text-muted-foreground"),
									children: "Add stock"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setDirection("remove"),
									className: cn("h-10 flex-1 rounded-lg border text-sm font-medium", direction === "remove" ? "border-red-500 bg-red-500 text-white" : "border-border text-muted-foreground"),
									children: "Remove stock"
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Reason",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: reason,
								onChange: (event) => {
									setReason(event.target.value);
									if (["damaged", "lost"].includes(event.target.value)) setDirection("remove");
								},
								className: "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring",
								children: REASONS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: item.value,
									children: item.label
								}, item.value))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Field, {
							label: "Quantity",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: "0.0001",
									step: "0.0001",
									value: quantity,
									onChange: (event) => setQuantity(event.target.value),
									className: "h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring",
									placeholder: "0"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: unitKey,
									onChange: (event) => setUnitKey(event.target.value),
									className: "h-10 max-w-[180px] rounded-lg border border-input bg-background px-2 text-sm outline-none focus:border-ring",
									children: (product?.units ?? []).map((unit) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: unit.unit_key,
										children: [unit.unit_name, unit.kind === "stock" ? " (stock)" : ""]
									}, unit.unit_key))
								})]
							}), product && selectedUnit && parsedQuantity > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "mt-1 block text-xs text-muted-foreground",
								children: [
									parsedQuantity.toLocaleString(),
									" ",
									selectedUnit.unit_name,
									" = ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [
										stockQuantity.toLocaleString(),
										" ",
										product.base_unit_name
									] }),
									selectedUnit.factor !== 1 && ` (1 ${selectedUnit.unit_name} = ${selectedUnit.factor.toLocaleString()} ${product.base_unit_name})`
								]
							})]
						}),
						isPositiveAdd && positiveAdjustmentValuation === "enter_cost" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Field, {
							label: "Acquisition cost per stock unit",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground",
									children: "Rs."
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: "0.000001",
									step: "0.000001",
									value: unitCost,
									onChange: (event) => setUnitCost(event.target.value),
									className: "h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-ring",
									placeholder: "Required"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-1 block text-xs text-muted-foreground",
								children: "This cost is blended into weighted-average inventory valuation."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Notes (optional)",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: notes,
								onChange: (event) => setNotes(event.target.value),
								className: "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring",
								placeholder: "Reference or explanation"
							})
						}),
						isPositiveAdd && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-xs text-muted-foreground sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-medium text-foreground",
								children: "Valuation: "
							}), positiveAdjustmentValuation === "uncosted" ? "Added quantity will be uncosted until a cost is established." : valuationPreview === "pending" ? "No reliable average cost exists; added quantity will be uncosted." : valuationPreview == null ? "Enter a cost to value this positive adjustment." : `Added stock value at ${formatCurrency(Number(valuationPreview))}.`]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-muted/50 px-3 py-2.5 sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted-foreground",
									children: "Resulting stock"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: cn("font-bold tabular-nums", resultingStock < 0 ? "text-red-600" : "text-foreground"),
									children: product ? `${resultingStock.toLocaleString()} ${product.base_unit_name}` : "—"
								})]
							}), resultingStock < 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-red-600",
								children: "This adjustment would result in negative stock. Check the company stock policy before saving."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								type: "button",
								onClick: () => router3.visit("/warehouse"),
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								disabled: !product || parsedQuantity <= 0 || stockQuantity <= 0 || isPositiveAdd && positiveAdjustmentValuation === "enter_cost" && Number(unitCost) <= 0 || processing,
								className: "gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "size-4" }),
									" ",
									processing ? "Saving…" : "Save adjustment"
								]
							})]
						})
					]
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardHeader, {
				className: "flex-row items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, {
					className: "flex items-center gap-2 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "size-4" }), " Recent adjustments"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
					href: "/warehouse/reports",
					className: "text-xs text-primary hover:underline",
					children: ["Open inventory history ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "inline size-3" })]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, { children: recent.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "py-8 text-center text-sm text-muted-foreground",
				children: "No stock adjustments yet."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full min-w-[640px]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-border text-left text-[11px] uppercase tracking-wider text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-2 py-2",
								children: "Product"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-2 py-2 text-right",
								children: "Change"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-2 py-2 text-right",
								children: "Before"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-2 py-2 text-right",
								children: "After"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-2 py-2",
								children: "Reason / reference"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-2 py-2",
								children: "User"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-2 py-2",
								children: "Date"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: recent.map((movement) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-border/60 text-sm last:border-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-2 py-2.5",
								children: movement.product?.name ?? "—"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								className: cn("px-2 py-2.5 text-right font-medium tabular-nums", Number(movement.quantity) < 0 ? "text-red-600" : "text-emerald-600"),
								children: [
									Number(movement.quantity) > 0 ? "+" : "",
									Number(movement.quantity).toLocaleString(),
									" ",
									movement.unit_name ?? movement.unit
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-2 py-2.5 text-right tabular-nums text-muted-foreground",
								children: movement.previous_balance == null ? "—" : `${Number(movement.previous_balance).toLocaleString()} ${movement.unit_name ?? movement.unit ?? ""}`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								className: "px-2 py-2.5 text-right tabular-nums",
								children: [
									Number(movement.running_balance).toLocaleString(),
									" ",
									movement.unit_name ?? movement.unit ?? ""
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-2 py-2.5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col gap-0.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
											variant: "outline",
											className: "w-fit text-[10px]",
											children: movement.type
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] text-muted-foreground",
											children: movement.notes || movement.reference
										}),
										movement.packaging_name && movement.packaging_quantity != null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[10px] text-muted-foreground",
											children: [
												"Entered: ",
												Number(movement.packaging_quantity).toLocaleString(),
												" ",
												movement.packaging_name
											]
										})
									]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-2 py-2.5 text-xs text-muted-foreground",
								children: movement.user || "—"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-2 py-2.5 text-xs text-muted-foreground",
								children: formatDate(movement.date)
							})
						]
					}, movement.id)) })]
				})
			}) })] })
		]
	});
}
function Field({ label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1.5 block text-xs font-medium",
			children: label
		}), children]
	});
}
//#endregion
export { WarehouseAdjustments as default };
