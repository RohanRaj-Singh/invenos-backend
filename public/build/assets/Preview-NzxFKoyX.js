import { i as router3, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as CircleCheck } from "./circle-check-DoVrqruV.js";
import { t as CircleX } from "./circle-x-DD61d8d0.js";
import { t as FileSpreadsheet } from "./file-spreadsheet-823D_C7d.js";
import { t as TriangleAlert } from "./triangle-alert-D5zO2woV.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
//#region resources/js/Pages/inventory/import/Preview.tsx
var import_jsx_runtime = require_jsx_runtime();
function ProductImportPreviewPage({ token, file, totals, missingRequired }) {
	const blocked = missingRequired.length > 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Import Preview" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => router3.visit("/inventory/import"),
					className: "flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), " Choose another file"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl sm:text-2xl font-semibold tracking-tight",
					children: "Preview"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted-foreground mt-1 flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "size-3.5" }), file.name]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Rows",
						value: totals.rows,
						tone: "neutral"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Ready",
						value: totals.valid,
						tone: "good"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Needs fixes",
						value: totals.invalid,
						tone: "bad"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Duplicates",
						value: totals.duplicate,
						tone: "warn"
					})
				]
			}),
			blocked && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "flex items-start gap-3 p-4 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "mt-0.5 size-4 shrink-0 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-medium",
					children: "Columns still need mapping"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-muted-foreground mt-0.5",
					children: [
						"Map a spreadsheet column to ",
						missingRequired.join(" and "),
						" before continuing."
					]
				})] })]
			}) }),
			!blocked && totals.missing_required > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "flex items-start gap-3 p-4 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "mt-0.5 size-4 shrink-0 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-muted-foreground",
					children: [
						totals.missing_required,
						" row",
						totals.missing_required === 1 ? "" : "s",
						" are missing a required field and will be skipped."
					]
				})]
			}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
				className: "p-4 text-sm text-muted-foreground",
				children: "Nothing has been imported yet. Next you can confirm which column maps to which field, review problem rows, and then import."
			}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-end gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					onClick: () => router3.visit("/inventory/import"),
					children: "Cancel"
				}), blocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					onClick: () => router3.visit(`/inventory/import/${token}/mapping`),
					children: "Map columns"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "outline",
					onClick: () => router3.visit(`/inventory/import/${token}/mapping`),
					children: "Map columns"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					onClick: () => router3.visit(`/inventory/import/${token}/validate`),
					children: "Review rows"
				})] })]
			})
		]
	})] });
}
function Stat({ label, value, tone }) {
	const icon = {
		neutral: null,
		good: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3.5 text-emerald-600" }),
		bad: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "size-3.5 text-red-500" }),
		warn: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-3.5 text-amber-600" })
	}[tone];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
		className: "p-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-1.5 text-xs text-muted-foreground",
			children: [icon, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 text-lg font-semibold tabular-nums",
			children: value.toLocaleString()
		})]
	}) });
}
//#endregion
export { ProductImportPreviewPage as default };
