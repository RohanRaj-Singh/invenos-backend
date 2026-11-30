import { n as Link_default, o as usePage } from "./index.esm-C1Lufhkg.js";
import { n as settingsCategory, r as visibleSettingsCategories } from "./categories-B0KGFY-D.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { D as ChevronRight, d as useAuth, v as Settings2 } from "./app-DknjJDlO.js";
//#region resources/js/Pages/Company/Settings/SettingsShell.tsx
var import_jsx_runtime = require_jsx_runtime();
function SettingsShell({ category, children }) {
	const { url } = usePage();
	const { can } = useAuth();
	const categories = visibleSettingsCategories(can);
	const current = settingsCategory(category);
	const isActive = (id, href, match = []) => id === category || url === href || match.some((prefix) => url.startsWith(prefix));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mx-auto max-w-6xl p-4 sm:p-6 lg:p-8",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
				className: "hidden lg:block",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
					className: "sticky top-4 space-y-0.5 rounded-xl border border-border bg-card p-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
							href: "/company/settings",
							className: cn("flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors", url === "/company/settings" ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings2, { className: "size-3.5" }), "Settings overview"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "my-1 border-t border-border" }),
						categories.map((item) => {
							const Icon = item.icon;
							const active = isActive(item.id, item.href, item.match);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
								href: item.href,
								className: cn("flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors", active ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-3.5 shrink-0" }), item.label]
							}, item.id);
						})
					]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "-mx-1 overflow-x-auto lg:hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex min-w-max gap-1 px-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
								href: "/company/settings",
								className: cn("rounded-lg border px-3 py-1.5 text-xs font-medium", url === "/company/settings" ? "border-primary/30 bg-primary/10 text-primary" : "border-border text-muted-foreground"),
								children: "Overview"
							}), categories.map((item) => {
								const active = isActive(item.id, item.href, item.match);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
									href: item.href,
									className: cn("rounded-lg border px-3 py-1.5 text-xs font-medium", active ? "border-primary/30 bg-primary/10 text-primary" : "border-border text-muted-foreground"),
									children: item.label
								}, item.id);
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1 text-[11px] text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
								href: "/company/settings",
								className: "hover:text-foreground",
								children: "Settings"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "size-3" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-foreground",
								children: current?.label ?? "Overview"
							})
						]
					}),
					children
				]
			})]
		})
	});
}
//#endregion
export { SettingsShell as default };
