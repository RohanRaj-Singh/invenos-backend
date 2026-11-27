import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var WandSparkles = createLucideIcon("wand-sparkles", [
	["path", {
		d: "m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72",
		key: "ul74o6"
	}],
	["path", {
		d: "m14 7 3 3",
		key: "1r5n42"
	}],
	["path", {
		d: "M5 6v4",
		key: "ilb8ba"
	}],
	["path", {
		d: "M19 14v4",
		key: "blhpug"
	}],
	["path", {
		d: "M10 2v2",
		key: "7u0qdc"
	}],
	["path", {
		d: "M7 8H3",
		key: "zfb6yr"
	}],
	["path", {
		d: "M21 16h-4",
		key: "1cnmox"
	}],
	["path", {
		d: "M11 3H9",
		key: "1obp7u"
	}]
]);
//#endregion
//#region resources/js/Pages/inventory/import/Mapping.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ProductImportMappingPage({ token, file, headers, mapping, fields, rows }) {
	const [values, setValues] = (0, import_react.useState)(Object.fromEntries(fields.map((field) => [field.value, mapping[field.value] === null || mapping[field.value] === void 0 ? "" : String(mapping[field.value])])));
	const [saving, setSaving] = (0, import_react.useState)(false);
	const usedColumns = Object.values(values).filter((value) => value !== "");
	const hasDuplicates = new Set(usedColumns).size !== usedColumns.length;
	const requiredMapped = values.name !== "" && values.sku !== "";
	const submit = () => {
		if (saving || hasDuplicates || !requiredMapped) return;
		setSaving(true);
		router3.post(`/inventory/import/${token}/mapping`, { mapping: Object.fromEntries(Object.entries(values).map(([field, column]) => [field, column === "" ? null : Number(column)])) }, {
			onError: () => setSaving(false),
			onFinish: () => setSaving(false)
		});
	};
	const autoDetect = () => router3.get(`/inventory/import/${token}/mapping`, {}, { preserveScroll: true });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Map Columns" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => router3.visit(`/inventory/import/${token}/preview`),
					className: "flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), " Back to preview"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl sm:text-2xl font-semibold tracking-tight",
					children: "Map columns"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted-foreground mt-1",
					children: [file.name, " — match each Invenos field to a spreadsheet column."]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
				className: "divide-y divide-border p-0",
				children: fields.map((field) => {
					const required = field.value === "name" || field.value === "sku";
					const duplicate = values[field.value] !== "" && Object.entries(values).filter(([, column]) => column === values[field.value]).length > 1;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 p-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "min-w-0 flex-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm font-medium",
								children: [field.label, required && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "ml-1 text-xs text-red-500",
									children: "required"
								})]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: values[field.value] ?? "",
							onChange: (event) => setValues((prev) => ({
								...prev,
								[field.value]: event.target.value
							})),
							className: `h-9 w-56 rounded-lg border bg-background px-2 text-sm outline-none focus:border-ring ${duplicate ? "border-red-400" : "border-input"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Not imported"
							}), headers.map((header, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: index,
								children: header || `Column ${index + 1}`
							}, `${header}-${index}`))]
						})]
					}, field.value);
				})
			}) }),
			hasDuplicates && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-red-500",
				children: "Two fields point at the same column. Give each field its own column."
			}),
			rows.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs font-medium uppercase tracking-wider text-muted-foreground",
					children: "First rows"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2 overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-left text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
							className: "text-muted-foreground",
							children: headers.map((header, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "whitespace-nowrap px-2 py-1 font-medium",
								children: header
							}, index))
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.map((row, rowIndex) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
							className: "border-t border-border",
							children: headers.map((_, columnIndex) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "whitespace-nowrap px-2 py-1 text-muted-foreground",
								children: row[columnIndex] ?? ""
							}, columnIndex))
						}, rowIndex)) })]
					})
				})]
			}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					className: "gap-1.5",
					onClick: autoDetect,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WandSparkles, { className: "size-3.5" }), " Auto-detect"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						onClick: () => router3.visit("/inventory"),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: submit,
						disabled: saving || hasDuplicates || !requiredMapped,
						children: saving ? "Saving..." : "Continue"
					})]
				})]
			})
		]
	})] });
}
//#endregion
export { ProductImportMappingPage as default };
