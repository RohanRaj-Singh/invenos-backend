import { a as useForm, i as router3, o as usePage, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as X } from "./x-BQUS0s1U.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { S as Plus } from "./app-CUDX3wc4.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
import SettingsShell from "./SettingsShell-DyycEPQm.js";
//#region resources/js/Pages/Company/CommissionRules.tsx
var import_jsx_runtime = require_jsx_runtime();
function CommissionRulesPage() {
	const { props } = usePage();
	const employees = props.employees ?? [];
	const rules = props.rules ?? [];
	const form = useForm({
		user_id: "",
		rate_type: "percentage",
		rate: "",
		starts_on: "",
		ends_on: ""
	});
	const submit = (event) => {
		event.preventDefault();
		form.post("/company/commission-rules", {
			preserveScroll: true,
			onSuccess: () => form.reset()
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Commission Rules" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SettingsShell, {
		category: "commissions",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight",
					children: "Commission Rules"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "Date-effective rates per employee. Rules never overlap."
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "space-y-3 p-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: submit,
						className: "grid grid-cols-1 gap-2 sm:grid-cols-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: form.data.user_id,
								onChange: (e) => form.setData("user_id", e.target.value),
								className: "h-9 rounded-lg border border-input bg-background px-2 text-sm sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: "Employee…"
								}), employees.map((e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: e.id,
									children: e.name
								}, e.id))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: form.data.rate_type,
								onChange: (e) => form.setData("rate_type", e.target.value),
								className: "h-9 rounded-lg border border-input bg-background px-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "percentage",
									children: "Percentage"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "fixed",
									children: "Fixed"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								step: "0.01",
								min: "0",
								value: form.data.rate,
								onChange: (e) => form.setData("rate", e.target.value),
								placeholder: "Rate",
								className: "h-9 rounded-lg border border-input bg-background px-2 text-sm"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								value: form.data.starts_on,
								onClick: (event) => {
									try {
										event.currentTarget.showPicker?.();
									} catch {}
								},
								onChange: (e) => form.setData("starts_on", e.target.value),
								className: "h-9 rounded-lg border border-input bg-background px-2 text-sm"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								value: form.data.ends_on,
								onClick: (event) => {
									try {
										event.currentTarget.showPicker?.();
									} catch {}
								},
								onChange: (e) => form.setData("ends_on", e.target.value),
								className: "h-9 rounded-lg border border-input bg-background px-2 text-sm"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "sm:col-span-6",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "submit",
									disabled: form.processing,
									className: "gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), " Add rule"]
								})
							})
						]
					}), Object.values(form.errors).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-red-500",
						children: Object.values(form.errors)[0]
					})]
				}) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
					className: "overflow-x-auto p-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "border-b border-border text-left text-xs text-muted-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 font-medium",
									children: "Employee"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 font-medium",
									children: "Type"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 font-medium",
									children: "Rate"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 font-medium",
									children: "Effective"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 font-medium",
									children: "Status"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 text-right font-medium",
									children: "Actions"
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", {
							className: "divide-y divide-border",
							children: [rules.map((rule) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 font-medium",
									children: rule.employee
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 capitalize",
									children: rule.rate_type
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: rule.rate_type === "percentage" ? `${rule.rate}%` : rule.rate
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "px-4 py-3 text-xs text-muted-foreground",
									children: [
										rule.starts_on,
										" → ",
										rule.ends_on ?? "open"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
										variant: "outline",
										children: rule.is_active ? "Active" : "Inactive"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 text-right",
									children: rule.is_active && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										className: "gap-1",
										onClick: () => router3.post(`/company/commission-rules/${rule.id}/end`, {}, { preserveScroll: true }),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" }), " End"]
									})
								})
							] }, rule.id)), rules.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								colSpan: 6,
								className: "px-4 py-8 text-center text-muted-foreground",
								children: "No rules yet."
							}) })]
						})]
					})
				}) })
			]
		})
	})] });
}
//#endregion
export { CommissionRulesPage as default };
