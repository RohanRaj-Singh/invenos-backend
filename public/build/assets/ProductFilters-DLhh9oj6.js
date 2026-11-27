import { i as __toESM, r as __exportAll, t as require_react } from "./react-DCO0ASPG.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as X } from "./x-BQUS0s1U.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { b as Search } from "./app-BJLOGooy.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var SlidersHorizontal = createLucideIcon("sliders-horizontal", [
	["path", {
		d: "M10 5H3",
		key: "1qgfaw"
	}],
	["path", {
		d: "M12 19H3",
		key: "yhmn1j"
	}],
	["path", {
		d: "M14 3v4",
		key: "1sua03"
	}],
	["path", {
		d: "M16 17v4",
		key: "1q0r14"
	}],
	["path", {
		d: "M21 12h-9",
		key: "1o4lsq"
	}],
	["path", {
		d: "M21 19h-5",
		key: "1rlt1p"
	}],
	["path", {
		d: "M21 5h-7",
		key: "1oszz2"
	}],
	["path", {
		d: "M8 10v4",
		key: "tgpxqk"
	}],
	["path", {
		d: "M8 12H3",
		key: "a7s4jb"
	}]
]);
//#endregion
//#region resources/js/Pages/inventory/components/ProductFilters.tsx
var ProductFilters_exports = /* @__PURE__ */ __exportAll({ default: () => ProductFilters });
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var STOCK_STATUSES = [
	{
		value: "all",
		label: "All"
	},
	{
		value: "in-stock",
		label: "In Stock"
	},
	{
		value: "low-stock",
		label: "Low Stock"
	},
	{
		value: "out-of-stock",
		label: "Out of Stock"
	},
	{
		value: "not-tracked",
		label: "Not Tracked"
	}
];
function ProductFilters({ search, onSearchChange, category, onCategoryChange, stockStatus, onStockStatusChange, completionStatus = "all", onCompletionStatusChange, archived = "active", onArchivedChange, categories = [], catalogMode = false }) {
	const [advancedOpen, setAdvancedOpen] = (0, import_react.useState)(false);
	const hasFilters = !!search || category !== "all" || !catalogMode && stockStatus !== "all" || completionStatus !== "all" || archived !== "active";
	const advancedCount = (category !== "all" ? 1 : 0) + (archived !== "active" ? 1 : 0) + (completionStatus !== "all" ? 1 : 0);
	const clearAll = () => {
		onSearchChange("");
		onCategoryChange("all");
		onStockStatusChange("all");
		onCompletionStatusChange?.("all");
		onArchivedChange?.("active");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative max-w-md",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						placeholder: "Search products by name, SKU, or barcode...",
						value: search,
						onChange: (e) => onSearchChange(e.target.value),
						className: "w-full h-10 pl-9 pr-9 rounded-xl border border-input bg-background text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30 transition-colors"
					}),
					search && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => onSearchChange(""),
						className: "absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground",
						"aria-label": "Clear search",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterGroup, {
					label: "Stock",
					options: STOCK_STATUSES,
					value: stockStatus,
					onChange: onStockStatusChange,
					disabled: catalogMode
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					className: "gap-1.5 shrink-0 sm:ml-auto",
					onClick: () => setAdvancedOpen((value) => !value),
					"aria-expanded": advancedOpen,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "size-3.5" }),
						"Advanced",
						advancedCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground",
							children: advancedCount
						})
					]
				})]
			}),
			advancedOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-2 rounded-xl border border-border bg-muted/20 p-3 sm:flex-row sm:items-center sm:gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterGroup, {
						label: "Category",
						options: [{
							value: "all",
							label: "All"
						}, ...categories.map((cat) => ({
							value: String(cat.id),
							label: cat.name
						}))],
						value: category,
						onChange: onCategoryChange
					}),
					!catalogMode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterGroup, {
						label: "Archive",
						options: [
							{
								value: "active",
								label: "Active"
							},
							{
								value: "archived",
								label: "Archived"
							},
							{
								value: "all",
								label: "Both"
							}
						],
						value: archived,
						onChange: (value) => onArchivedChange?.(value)
					}),
					onCompletionStatusChange && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterGroup, {
						label: "Detail",
						options: [
							{
								value: "all",
								label: "All"
							},
							{
								value: "complete",
								label: "Complete"
							},
							{
								value: "incomplete",
								label: "Needs attention"
							}
						],
						value: completionStatus,
						onChange: (value) => onCompletionStatusChange(value)
					})
				]
			}),
			hasFilters && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: clearAll,
				className: "text-xs text-muted-foreground hover:text-foreground underline underline-offset-2",
				children: "Clear all filters"
			})
		]
	});
}
function FilterGroup({ label, options, value, onChange, disabled = false }) {
	if (disabled) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-w-0 items-center gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex items-center gap-1.5 overflow-x-auto scrollbar-none",
			children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
				label: option.label,
				active: value === option.value,
				onClick: () => onChange(option.value)
			}, option.value))
		})]
	});
}
function Chip({ label, active, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		onClick,
		"aria-pressed": active,
		className: cn("shrink-0 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors", active ? "border-foreground bg-foreground text-background" : "border-border bg-background text-muted-foreground hover:text-foreground"),
		children: label
	});
}
//#endregion
export { ProductFilters_exports as n, ProductFilters as t };
