import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, t as Head_default } from "./index.esm-DzyjH29e.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as Check } from "./check-BFfFFZZu.js";
import { t as CircleCheck } from "./circle-check-DoVrqruV.js";
import { t as CircleX } from "./circle-x-DD61d8d0.js";
import { t as TriangleAlert } from "./triangle-alert-D5zO2woV.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
//#region resources/js/Pages/inventory/import/Validate.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ProductImportValidatePage({ token, file, totals, rows, skipRows }) {
	const [skipped, setSkipped] = (0, import_react.useState)(skipRows);
	const [importing, setImporting] = (0, import_react.useState)(false);
	const problemRows = rows.filter((row) => row.errors.length > 0 || row.warnings.length > 0);
	const importable = totals.valid;
	const toggle = (index) => setSkipped((prev) => prev.includes(index) ? prev.filter((value) => value !== index) : [...prev, index]);
	const confirm = () => {
		if (importing) return;
		setImporting(true);
		router3.post(`/inventory/import/${token}/confirm`, { skip_rows: skipped }, {
			onError: () => setImporting(false),
			onFinish: () => setImporting(false)
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Review Import" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => router3.visit(`/inventory/import/${token}/preview`),
					className: "flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground mb-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), " Back to preview"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl sm:text-2xl font-semibold tracking-tight",
					children: "Review rows"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted-foreground mt-1",
					children: [
						file.name,
						" — ",
						importable,
						" of ",
						totals.rows,
						" rows will be imported."
					]
				})
			] }),
			problemRows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "flex items-center gap-3 p-4 text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-4 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-muted-foreground",
					children: "Every row looks valid. Nothing to skip."
				})]
			}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "p-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 border-b border-border px-4 py-3 text-xs font-medium uppercase tracking-wider text-muted-foreground",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-3.5 text-amber-600" }),
						problemRows.length,
						" row",
						problemRows.length === 1 ? "" : "s",
						" need attention"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "max-h-[26rem] overflow-y-auto divide-y divide-border",
					children: problemRows.map((row) => {
						const isSkipped = skipped.includes(row.index);
						const blocking = row.errors.length > 0;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3 p-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => toggle(row.index),
									"aria-pressed": isSkipped,
									className: `mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border ${isSkipped ? "border-primary bg-primary text-primary-foreground" : "border-input"}`,
									children: isSkipped && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-xs text-muted-foreground",
												children: ["Row ", row.index + 2]
											}),
											blocking ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "size-3.5 text-red-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-3.5 text-amber-600" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "truncate text-sm font-medium",
												children: [
													row.values.name || "(no name)",
													" · ",
													row.values.sku || "(no SKU)"
												]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "mt-1 space-y-0.5 text-xs text-muted-foreground",
										children: [...row.errors, ...row.warnings].map((message, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: message }, index))
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] uppercase tracking-wide text-muted-foreground",
									children: blocking ? "skipped" : isSkipped ? "skip" : "will import"
								})
							]
						}, row.index);
					})
				})]
			}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted-foreground",
					children: [skipped.length, " marked to skip · excludes rows that cannot be imported anyway"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						onClick: () => router3.visit("/inventory"),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: confirm,
						disabled: importing,
						children: importing ? "Importing..." : `Import ${importable} product${importable === 1 ? "" : "s"}`
					})]
				})]
			})
		]
	})] });
}
//#endregion
export { ProductImportValidatePage as default };
