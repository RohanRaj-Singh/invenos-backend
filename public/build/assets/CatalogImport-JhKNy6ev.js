import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, o as usePage, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as Check } from "./check-BFfFFZZu.js";
import { t as PackagePlus } from "./package-plus-BjX_WD8A.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { P as toast, b as Search, n as formatCurrency } from "./app-CUDX3wc4.js";
//#region resources/js/Pages/inventory/CatalogImport.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function CatalogImportPage() {
	const { props } = usePage();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CatalogImport, {
		products: props.products || [],
		categories: props.categories || [],
		meta: props.meta || {},
		filters: props.filters || {}
	});
}
function CatalogImport({ products = [], categories = [], meta = {}, filters = {} }) {
	const [search, setSearch] = (0, import_react.useState)(filters.search || "");
	const [category, setCategory] = (0, import_react.useState)(filters.category_id ? String(filters.category_id) : "all");
	const [selected, setSelected] = (0, import_react.useState)([]);
	const [importing, setImporting] = (0, import_react.useState)(false);
	const adoptedCount = (0, import_react.useMemo)(() => products.filter((p) => p.already_imported).length, [products]);
	const selectable = products.filter((p) => !p.already_imported);
	const allSelected = selectable.length > 0 && selectable.every((p) => selected.includes(p.id));
	function navigate(page = 1, next) {
		const nextSearch = next?.search ?? search;
		const nextCategory = next?.category ?? category;
		router3.get("/inventory/catalog", {
			search: nextSearch,
			category_id: nextCategory === "all" ? "" : nextCategory,
			per_page: filters.per_page || 25,
			page
		}, {
			preserveState: true,
			preserveScroll: true,
			replace: true,
			only: [
				"products",
				"meta",
				"filters"
			]
		});
	}
	function toggle(id) {
		setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
	}
	function togglePage() {
		if (allSelected) setSelected((prev) => prev.filter((id) => !selectable.some((p) => p.id === id)));
		else setSelected((prev) => Array.from(/* @__PURE__ */ new Set([...prev, ...selectable.map((p) => p.id)])));
	}
	function submit() {
		if (selected.length === 0 || importing) return;
		setImporting(true);
		router3.post("/inventory/catalog", { product_ids: selected }, {
			onSuccess: () => {
				toast.success("Products added to inventory");
				setSelected([]);
				router3.visit("/inventory");
			},
			onError: (errors) => toast.error(String(Object.values(errors)[0] || "Could not add products")),
			onFinish: () => setImporting(false)
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Add Products" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => router3.visit("/inventory"),
						className: "flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), " Back to Inventory"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl sm:text-2xl font-semibold tracking-tight",
						children: "Import Products"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground mt-1",
						children: "Import templates from your organization's catalog. Each import creates your own copy — editing it later never changes the template or another company's product."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					onClick: submit,
					disabled: selected.length === 0 || importing,
					className: "gap-1.5 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PackagePlus, { className: "size-4" }), importing ? "Importing..." : `Import ${selected.length || ""} Product${selected.length === 1 ? "" : "s"}`]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: search,
						onChange: (e) => setSearch(e.target.value),
						onKeyDown: (e) => {
							if (e.key === "Enter") navigate(1);
						},
						placeholder: "Search catalog by name, SKU, or barcode...",
						className: "w-full h-10 pl-9 pr-3 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: category,
					onChange: (e) => {
						setCategory(e.target.value);
						navigate(1, { category: e.target.value });
					},
					className: "h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "all",
						children: "All categories"
					}), categories.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: c.id,
						children: c.name
					}, c.id))]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					meta.total ?? products.length,
					" catalog products · ",
					adoptedCount,
					" on this page already imported"
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: togglePage,
					disabled: selectable.length === 0,
					className: "font-medium text-primary disabled:opacity-40",
					children: allSelected ? "Clear page" : "Select page"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl border border-border divide-y divide-border overflow-hidden",
				children: [products.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-10 text-center text-sm text-muted-foreground",
					children: "No catalog products match this search."
				}), products.map((product) => {
					const adopted = product.already_imported;
					const checked = selected.includes(product.id);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: cn("flex items-center gap-3 p-3.5 transition-colors", adopted ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:bg-muted/40"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: cn("flex items-center justify-center size-5 rounded border shrink-0", checked ? "bg-primary border-primary text-primary-foreground" : "border-input"),
								children: checked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3.5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								className: "sr-only",
								checked,
								disabled: adopted,
								onChange: () => toggle(product.id)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-medium truncate",
										children: product.name
									}), adopted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground",
										children: "Imported"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-xs text-muted-foreground truncate",
									children: [product.sku, product.category ? ` · ${product.category.name}` : ""]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-medium tabular-nums shrink-0",
								children: formatCurrency(Number(product.selling_units?.[0]?.sale_price ?? 0))
							})
						]
					}, product.id);
				})]
			}),
			meta.last_page > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						size: "sm",
						disabled: meta.current_page <= 1,
						onClick: () => navigate(meta.current_page - 1),
						children: "Prev"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs text-muted-foreground",
						children: [
							"Page ",
							meta.current_page,
							" of ",
							meta.last_page
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						size: "sm",
						disabled: meta.current_page >= meta.last_page,
						onClick: () => navigate(meta.current_page + 1),
						children: "Next"
					})
				]
			})
		]
	})] });
}
//#endregion
export { CatalogImportPage as default };
