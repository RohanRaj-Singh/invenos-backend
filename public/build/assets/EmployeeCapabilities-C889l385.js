import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, o as usePage, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { _ as ShieldCheck } from "./app-CUDX3wc4.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
//#region resources/js/Pages/Company/EmployeeCapabilities.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var GROUPS = {
	sales: "Sales",
	returns: "Sales",
	contacts: "Customers",
	products: "Products & Inventory",
	inventory: "Products & Inventory",
	purchases: "Purchasing",
	payments: "Finance",
	expenses: "Finance",
	reports: "Finance",
	employees: "Administration",
	settings: "Administration",
	commissions: "Commissions",
	dashboard: "General"
};
var LABELS = {
	"sales.view": "View sales",
	"sales.view_own": "View own sales",
	"sales.view_all": "View all company sales",
	"sales.create": "Create sales",
	"sales.delete": "Delete sales",
	"sales.print_invoice": "Print invoices",
	"returns.manage": "Process returns",
	"contacts.view": "View customers",
	"contacts.create": "Create customers",
	"contacts.edit": "Edit customers",
	"contacts.delete": "Delete customers",
	"contacts.view_balance": "View customer balances",
	"products.view": "View products",
	"products.create": "Create products",
	"products.edit": "Edit products",
	"products.delete": "Delete products",
	"products.view_cost": "View product cost",
	"inventory.view": "View stock",
	"inventory.adjust_stock": "Adjust stock",
	"purchases.view": "View purchases",
	"purchases.create": "Create purchases",
	"purchases.delete": "Delete purchases",
	"purchases.print": "Print purchases",
	"purchases.view_cost": "View purchase cost",
	"payments.view": "View payments",
	"payments.create": "Record payments",
	"payments.delete": "Reverse payments",
	"expenses.view": "View expenses",
	"expenses.create": "Create expenses",
	"reports.view": "View reports",
	"reports.print": "Print reports",
	"reports.export": "Export reports",
	"reports.view_financial": "View financial reports",
	"employees.manage": "Manage employees",
	"settings.view": "View settings",
	"settings.manage": "Manage settings",
	"commissions.view": "View own commission",
	"commissions.manage": "Manage commission rules",
	"commissions.payout": "Mark commission paid"
};
function EmployeeCapabilitiesPage() {
	const { props } = usePage();
	const employee = props.employee;
	const catalog = props.catalog ?? [];
	const profile = props.profile ?? [];
	const initialOverrides = props.overrides ?? {};
	const initial = (cap) => cap in initialOverrides ? !!initialOverrides[cap] : profile.includes(cap);
	const [state, setState] = (0, import_react.useState)(() => Object.fromEntries(catalog.map((cap) => [cap, initial(cap)])));
	const [discount, setDiscount] = (0, import_react.useState)(props.maxDiscountPct == null ? "" : String(props.maxDiscountPct));
	const [saving, setSaving] = (0, import_react.useState)(false);
	const toggle = (cap) => setState((prev) => ({
		...prev,
		[cap]: !prev[cap]
	}));
	const save = () => {
		const overrides = {};
		for (const cap of catalog) if (state[cap] !== profile.includes(cap)) overrides[cap] = state[cap];
		setSaving(true);
		router3.put(`/company/employees/${employee.id}/capabilities`, {
			overrides,
			max_discount_pct: discount === "" ? null : Number(discount)
		}, {
			preserveScroll: true,
			onFinish: () => setSaving(false)
		});
	};
	const grouped = catalog.reduce((acc, cap) => {
		const group = GROUPS[cap.split(".")[0]] ?? "Other";
		acc[group] = acc[group] ?? [];
		acc[group].push(cap);
		return acc;
	}, {});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: `Capabilities · ${employee.name}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-4xl space-y-5 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "ghost",
						size: "sm",
						className: "-ml-2 gap-1.5",
						onClick: () => router3.visit("/company/employees"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }), " Back"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-lg font-semibold tracking-tight",
						children: employee.name
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted-foreground",
						children: [
							"Base role: ",
							employee.role_label,
							" · @",
							employee.username
						]
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					onClick: save,
					disabled: saving,
					className: "gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-4" }),
						" ",
						saving ? "Saving…" : "Save"
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "space-y-2 p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "text-sm font-medium",
						children: "Discount limit"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 0,
							max: 100,
							step: "0.01",
							value: discount,
							onChange: (e) => setDiscount(e.target.value),
							placeholder: "No limit",
							className: "h-9 w-40 rounded-lg border border-input bg-background px-3 text-sm"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm text-muted-foreground",
							children: "% maximum per sale"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "Leave empty for no independent limit. Enforced on the server."
					})
				]
			}) }),
			Object.entries(grouped).map(([group, caps]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "mb-2 text-sm font-semibold",
					children: group
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-border",
					children: caps.map((cap) => {
						const inherited = profile.includes(cap);
						const checked = state[cap];
						const overridden = checked !== inherited;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex cursor-pointer items-center justify-between gap-3 py-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-sm",
								children: [LABELS[cap] ?? cap, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "ml-2 text-xs text-muted-foreground",
									children: overridden ? "Custom" : inherited ? "Enabled by role" : "Disabled by role"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked,
								onChange: () => toggle(cap),
								className: "size-4 rounded border-input accent-primary"
							})]
						}, cap);
					})
				})]
			}) }, group))
		]
	})] });
}
//#endregion
export { EmployeeCapabilitiesPage as default };
