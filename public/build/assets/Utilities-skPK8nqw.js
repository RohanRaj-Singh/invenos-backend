import { i as router3, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as ScrollText } from "./scroll-text-CZW1H2m8.js";
import { t as Trash2 } from "./trash-2-D6E37i_K.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { N as Activity, d as useAuth, f as Wallet, j as Calculator } from "./app-BJLOGooy.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
//#region resources/js/Pages/Company/Utilities.tsx
var import_jsx_runtime = require_jsx_runtime();
function CompanyUtilitiesPage() {
	const { user, can } = useAuth();
	const commissionTools = [];
	if (can("commissions", "manage")) commissionTools.push({
		label: "Commissions",
		description: "Calculate, approve, pay and review history",
		href: "/company/commissions",
		icon: Calculator
	});
	else if (can("commissions", "view")) commissionTools.push({
		label: "My Commission",
		description: "Your own calculations and payouts",
		href: "/company/commissions/mine",
		icon: Wallet
	});
	const systemTools = [];
	if (user?.is_platform_admin) systemTools.push({
		label: "Recycle Bin",
		description: "Restore or permanently delete records",
		href: "/utilities/recycle-bin",
		icon: Trash2
	}, {
		label: "Audit Log",
		description: "Installation-wide activity trail",
		href: "/utilities/audit-log",
		icon: ScrollText
	}, {
		label: "System Health",
		description: "Runtime and service status",
		href: "/utilities/system-health",
		icon: Activity
	});
	const groups = [{
		title: "Commission",
		tools: commissionTools
	}, {
		title: "System",
		tools: systemTools
	}].filter((group) => group.tools.length > 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Utilities" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-4xl space-y-6 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "size-5 text-primary" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight",
					children: "Utilities"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-sm text-muted-foreground",
					children: "Supporting tools that work alongside the company modules."
				})] })]
			}),
			groups.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
				className: "py-10 text-center text-sm text-muted-foreground",
				children: "No utilities are available for your access level."
			}) }),
			groups.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-xs font-semibold uppercase tracking-wider text-muted-foreground",
					children: group.title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
					children: group.tools.map((tool) => {
						const Icon = tool.icon;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => router3.visit(tool.href),
							className: "flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-ring hover:bg-muted/40",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block truncate text-xs font-medium",
									children: tool.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block truncate text-[11px] text-muted-foreground",
									children: tool.description
								})]
							})]
						}, tool.href);
					})
				})]
			}, group.title))
		]
	})] });
}
//#endregion
export { CompanyUtilitiesPage as default };
