import { t as require_jsx_runtime } from "./jsx-runtime-Do9val7F.js";
import { t as Info } from "./info-BfxMa3Fw.js";
import { t as ShieldCheck } from "./shield-check-DmSKa24n.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { At as router3 } from "./app-CfMwUEGC.js";
import { n as CardContent, t as Card } from "./card-1EYOepvR.js";
//#region resources/js/Pages/settings/Index.tsx
var import_jsx_runtime = require_jsx_runtime();
/**
* Installation-level settings.
*
* Company-operational settings (receipt, POS, inventory, sales, purchases) live
* in the company ERP at /company/settings — they are per-company and must not be
* duplicated here. Backup and Restore remain available to platform staff but are
* not advertised in the UI because they operate on the whole installation.
*/
var SECTIONS = [{
	id: "about",
	label: "About System",
	desc: "Version, tech stack, and system information",
	icon: Info,
	href: "/settings/about",
	color: "text-slate-600"
}];
function SettingsDashboardPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-start gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "size-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-5 text-primary" })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-2 text-muted-foreground mb-1",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-semibold uppercase tracking-wider",
						children: "System"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl sm:text-2xl font-semibold tracking-tight",
					children: "System"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground mt-1",
					children: "Installation-wide information. Company settings live in each company's ERP."
				})
			] })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
			children: SECTIONS.map((s) => {
				const Icon = s.icon;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => router3.visit(s.href),
					className: "w-full text-left group",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						size: "sm",
						className: "transition-all hover:shadow-md hover:border-primary/20 active:scale-[0.99] h-full",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
							className: "p-5",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: cn("size-10 rounded-lg flex items-center justify-center shrink-0 bg-muted group-hover:bg-primary/10 transition-colors", s.color),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-5" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex-1 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-semibold",
										children: s.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground mt-0.5",
										children: s.desc
									})]
								})]
							})
						})
					})
				}, s.id);
			})
		})]
	});
}
//#endregion
export { SettingsDashboardPage as default };
