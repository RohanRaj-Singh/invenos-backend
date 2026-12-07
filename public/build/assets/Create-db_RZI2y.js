import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { a as useForm, i as router3, o as usePage } from "./index.esm-DzyjH29e.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as Factory } from "./factory-C8nNxyyz.js";
import { t as Save } from "./save-D4S_dtxM.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { t as formatCurrency } from "./app-FcS__GHb.js";
import { i as CardTitle, n as CardContent, r as CardHeader, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, r as DialogDescription, t as Dialog } from "./dialog-DcxXwhj1.js";
//#region resources/js/Pages/warehouse/Production/Create.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function createRequestKey() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
	return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
function ProductionCreate() {
	const { props } = usePage();
	const products = props.products ?? [];
	const [confirmOpen, setConfirmOpen] = (0, import_react.useState)(false);
	const [idempotencyKey, setIdempotencyKey] = (0, import_react.useState)(createRequestKey);
	const form = useForm({
		product_id: props.selected_product_id ? String(props.selected_product_id) : "",
		quantity: "",
		unit_key: "base",
		base_cost: "",
		packaging_cost: "",
		labour_cost: "",
		other_cost: "",
		production_date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
		notes: "",
		idempotency_key: idempotencyKey
	});
	const product = (0, import_react.useMemo)(() => products.find((item) => String(item.id) === String(form.data.product_id)) ?? null, [products, form.data.product_id]);
	const quantity = Number(form.data.quantity) || 0;
	const selectedUnit = (product?.units ?? []).find((item) => item.unit_key === form.data.unit_key) ?? (product?.units ?? []).find((item) => item.unit_key === "base") ?? null;
	const stockQuantity = selectedUnit ? Math.round(quantity * selectedUnit.factor * 100) / 100 : 0;
	const total = [
		form.data.base_cost,
		form.data.packaging_cost,
		form.data.labour_cost,
		form.data.other_cost
	].reduce((sum, value) => sum + (Number(value) || 0), 0);
	const unitCost = stockQuantity > 0 ? total / stockQuantity : 0;
	const enteredUnitCost = quantity > 0 ? total / quantity : 0;
	const submit = (event) => {
		event?.preventDefault();
		setConfirmOpen(true);
	};
	const post = () => {
		form.transform((data) => ({
			...data,
			idempotency_key: idempotencyKey
		}));
		form.post("/warehouse/production", {
			preserveScroll: true,
			onFinish: () => setConfirmOpen(false),
			onError: () => setIdempotencyKey(createRequestKey())
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-3xl space-y-5 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				size: "sm",
				className: "-ml-2 gap-1.5",
				onClick: () => router3.visit("/warehouse/production"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), " Back to Production"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Factory, { className: "size-5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight",
					children: "New production entry"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-sm text-muted-foreground",
					children: "Record finished stock and its production cost. Inventory will value the receipt."
				})] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: submit,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
					className: "text-sm",
					children: "Production details"
				}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Finished product",
							error: form.errors.product_id,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: form.data.product_id,
								onChange: (event) => {
									form.setData("product_id", event.target.value);
									form.setData("unit_key", "base");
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
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Field, {
							label: "Production quantity",
							error: form.errors.quantity,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: "0.0001",
										step: "0.0001",
										value: form.data.quantity,
										onChange: (event) => form.setData("quantity", event.target.value),
										className: "h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring",
										placeholder: "0"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: form.data.unit_key,
										onChange: (event) => form.setData("unit_key", event.target.value),
										className: "h-10 max-w-[180px] rounded-lg border border-input bg-background px-2 text-sm outline-none focus:border-ring",
										children: (product?.units ?? []).map((unit) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
											value: unit.unit_key,
											children: [unit.unit_name, unit.kind === "stock" ? " (stock)" : ""]
										}, unit.unit_key))
									})]
								}),
								form.errors.unit_key && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mt-1 block text-xs text-red-500",
									children: form.errors.unit_key
								}),
								product && selectedUnit && quantity > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "mt-1 block text-xs text-muted-foreground",
									children: [
										quantity.toLocaleString(),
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
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Production date",
							error: form.errors.production_date,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								value: form.data.production_date,
								onChange: (event) => form.setData("production_date", event.target.value),
								className: "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring"
							})
						})
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					className: "mt-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
						className: "text-sm",
						children: "Cost breakdown"
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
						className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CostField, {
								label: "Base production cost",
								value: form.data.base_cost,
								error: form.errors.base_cost,
								onChange: (value) => form.setData("base_cost", value)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CostField, {
								label: "Packaging cost",
								value: form.data.packaging_cost,
								error: form.errors.packaging_cost,
								onChange: (value) => form.setData("packaging_cost", value)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CostField, {
								label: "Labour cost",
								value: form.data.labour_cost,
								error: form.errors.labour_cost,
								onChange: (value) => form.setData("labour_cost", value)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CostField, {
								label: "Other cost",
								value: form.data.other_cost,
								error: form.errors.other_cost,
								onChange: (value) => form.setData("other_cost", value)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "sm:col-span-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Notes (optional)",
									error: form.errors.notes,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										value: form.data.notes,
										onChange: (event) => form.setData("notes", event.target.value),
										rows: 2,
										className: "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3 rounded-lg bg-muted/50 p-3 sm:col-span-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-[10px] uppercase tracking-wider text-muted-foreground",
										children: "Total production cost"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-0.5 text-lg font-bold tabular-nums",
										children: formatCurrency(total)
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-[10px] uppercase tracking-wider text-muted-foreground",
										children: "Cost per stock unit"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-0.5 text-lg font-bold tabular-nums",
										children: stockQuantity > 0 ? `${formatCurrency(unitCost)} / ${product?.base_unit_name}` : "—"
									})] }),
									selectedUnit && selectedUnit.factor !== 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "col-span-2 text-xs text-muted-foreground",
										children: [
											"Cost per entered ",
											selectedUnit.unit_name,
											": ",
											quantity > 0 ? formatCurrency(enteredUnitCost) : "—"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2 sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									onClick: () => router3.visit("/warehouse/production"),
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "submit",
									disabled: !product || quantity <= 0 || stockQuantity <= 0 || form.processing,
									className: "gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "size-4" }), " Review & post"]
								})]
							})
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: confirmOpen,
				onOpenChange: setConfirmOpen,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-md",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Post production entry?" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, { children: "The finished quantity will be added to inventory at the calculated cost." })] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
									label: "Product",
									value: product?.name ?? "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
									label: "Quantity",
									value: `${quantity.toLocaleString()} ${selectedUnit?.unit_name ?? ""}`
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
									label: "Stock quantity",
									value: `${stockQuantity.toLocaleString()} ${product?.base_unit_name ?? ""}`
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
									label: "Total cost",
									value: formatCurrency(total)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
									label: "Cost per stock unit",
									value: stockQuantity > 0 ? `${formatCurrency(unitCost)} / ${product?.base_unit_name}` : "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
									label: "Status",
									value: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
										variant: "outline",
										className: "text-[10px]",
										children: "Posted"
									})
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								onClick: () => setConfirmOpen(false),
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								onClick: post,
								disabled: form.processing,
								className: "gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "size-4" }),
									" ",
									form.processing ? "Posting…" : "Post production"
								]
							})]
						})
					]
				})
			})
		]
	});
}
function Field({ label, error, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mb-1.5 block text-xs font-medium",
				children: label
			}),
			children,
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-1 block text-xs text-red-500",
				children: error
			})
		]
	});
}
function CostField({ label, value, error, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
		label,
		error,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground",
				children: "Rs."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: "number",
				min: "0",
				step: "0.01",
				value,
				onChange: (event) => onChange(event.target.value),
				className: "h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-ring",
				placeholder: "0"
			})]
		})
	});
}
function Row({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center justify-between gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted-foreground",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium text-right",
			children: value
		})]
	});
}
//#endregion
export { ProductionCreate as default };
