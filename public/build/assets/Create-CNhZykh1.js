import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { a as useForm, n as Link_default, t as Head_default } from "./index.esm-DzyjH29e.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as Send } from "./send-B9QCD6RX.js";
import { t as Trash2 } from "./trash-2-D6E37i_K.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { C as Plus } from "./app-FcS__GHb.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
//#region resources/js/Pages/warehouse/Transfers/Create.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function CreateTransferPage(props) {
	const form = useForm({
		destination_company_id: "",
		notes: "",
		items: [{
			source_product_id: "",
			quantity: 1,
			unit_key: "base",
			transfer_unit_cost: ""
		}]
	});
	const [search, setSearch] = (0, import_react.useState)("");
	const productFor = (id) => props.products.find((product) => product.id === Number(id));
	const filteredProducts = (0, import_react.useMemo)(() => {
		const query = search.trim().toLowerCase();
		if (query === "") return props.products;
		return props.products.filter((product) => `${product.name} ${product.sku}`.toLowerCase().includes(query));
	}, [props.products, search]);
	const updateRow = (index, values) => {
		form.setData("items", form.data.items.map((row, rowIndex) => rowIndex === index ? {
			...row,
			...values
		} : row));
	};
	const chooseProduct = (index, id) => {
		const product = productFor(id === "" ? "" : Number(id));
		updateRow(index, {
			source_product_id: id === "" ? "" : Number(id),
			unit_key: "base",
			transfer_unit_cost: product?.average_cost ?? ""
		});
	};
	const lines = form.data.items.map((row) => {
		const product = productFor(row.source_product_id);
		const unit = product?.units.find((option) => option.unit_key === row.unit_key);
		const quantity = Number(row.quantity || 0) * (unit?.factor ?? 1);
		return {
			quantity,
			value: quantity * Number(row.transfer_unit_cost || 0),
			product,
			unit
		};
	});
	const totalQuantity = lines.reduce((sum, line) => sum + line.quantity, 0);
	const totalValue = lines.reduce((sum, line) => sum + line.value, 0);
	const submit = (event) => {
		event.preventDefault();
		form.post("/transfers");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Send stock" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-4xl space-y-4 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
				href: "/transfers",
				className: "inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), " Back to transfers"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-xl font-semibold tracking-tight",
				children: "Send stock"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-0.5 text-sm text-muted-foreground",
				children: [
					"Stock leaves ",
					props.company.name,
					" immediately and is added to the receiving company's inventory."
				]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: submit,
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
						className: "grid grid-cols-1 gap-4 p-4 sm:grid-cols-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Send to",
							error: form.errors.destination_company_id,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								required: true,
								value: form.data.destination_company_id,
								onChange: (event) => form.setData("destination_company_id", event.target.value),
								className: "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Choose a company"
								}), props.destinations.map((destination) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: destination.id,
									children: [
										destination.name,
										" (",
										destination.code,
										")"
									]
								}, destination.id))]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Note (optional)",
							error: form.errors.notes,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: form.data.notes,
								onChange: (event) => form.setData("notes", event.target.value),
								placeholder: "Reference for the receiver",
								className: "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring"
							})
						})]
					}) }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
						className: "space-y-3 p-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-semibold",
									children: "Products"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										value: search,
										onChange: (event) => setSearch(event.target.value),
										placeholder: "Search products…",
										className: "h-8 w-44 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:border-ring"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "button",
										variant: "outline",
										size: "sm",
										className: "gap-1",
										onClick: () => form.setData("items", [...form.data.items, {
											source_product_id: "",
											quantity: 1,
											unit_key: "base",
											transfer_unit_cost: ""
										}]),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" }), " Add line"]
									})]
								})]
							}),
							form.data.items.map((row, index) => {
								const product = productFor(row.source_product_id);
								const line = lines[index];
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border border-border p-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,2fr)_90px_110px_110px_auto] sm:items-end",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
												label: "Product",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
													value: row.source_product_id,
													onChange: (event) => chooseProduct(index, event.target.value),
													className: "h-9 w-full rounded-lg border border-input bg-background px-2 text-sm",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "",
														children: "Choose product"
													}), filteredProducts.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
														value: option.id,
														disabled: option.stock_quantity <= 0,
														children: [
															option.name,
															" · ",
															option.sku,
															" · ",
															option.stock_quantity,
															" ",
															option.base_unit_name
														]
													}, option.id))]
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
												label: "Quantity",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "number",
													min: "0.0001",
													step: "any",
													value: row.quantity,
													onChange: (event) => updateRow(index, { quantity: event.target.value }),
													className: "h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
												label: "Unit",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
													value: row.unit_key,
													onChange: (event) => updateRow(index, { unit_key: event.target.value }),
													disabled: !product,
													className: "h-9 w-full rounded-lg border border-input bg-background px-2 text-sm disabled:opacity-50",
													children: (product?.units ?? [{
														unit_key: "base",
														unit_name: "Stock unit"
													}]).map((unit) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: unit.unit_key,
														children: unit.unit_name
													}, unit.unit_key))
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
												label: "Unit cost",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "number",
													min: "0",
													step: "any",
													value: row.transfer_unit_cost,
													onChange: (event) => updateRow(index, { transfer_unit_cost: event.target.value }),
													className: "h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												variant: "ghost",
												size: "icon",
												disabled: form.data.items.length === 1,
												onClick: () => form.setData("items", form.data.items.filter((_, rowIndex) => rowIndex !== index)),
												"aria-label": "Remove line",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4 text-red-600" })
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: cn("mt-1.5 text-[11px]", product && line.quantity > product.stock_quantity ? "text-red-600" : "text-muted-foreground"),
										children: [product ? `${line.quantity.toLocaleString(void 0, { maximumFractionDigits: 4 })} ${product.base_unit_name} in stock units · ${line.quantity.toLocaleString(void 0, { maximumFractionDigits: 4 })} × ${Number(row.transfer_unit_cost || 0).toLocaleString()} = ${line.value.toLocaleString()}` : "Choose a product to see the stock-unit quantity and value.", product && line.quantity > product.stock_quantity && " · exceeds available stock"]
									})]
								}, index);
							}),
							form.errors.items && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-red-500",
								children: form.errors.items
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted-foreground",
									children: "Total"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-medium tabular-nums",
									children: [
										totalQuantity.toLocaleString(),
										" units · ",
										totalValue.toLocaleString(void 0, { minimumFractionDigits: 2 })
									]
								})]
							})
						]
					}) }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "outline",
							onClick: () => history.back(),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "submit",
							disabled: form.processing,
							className: "gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "size-4" }),
								" ",
								form.processing ? "Sending…" : "Send stock"
							]
						})]
					})
				]
			})
		]
	})] });
}
function Field({ label, error, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			className: "mb-1.5 block text-xs font-medium",
			children: label
		}),
		children,
		error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 text-xs text-red-500",
			children: error
		})
	] });
}
//#endregion
export { CreateTransferPage as default };
