import { n as Link_default, o as usePage } from "./index.esm-C1Lufhkg.js";
import { t as History } from "./history-CAJMi7RW.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { A as Calculator } from "./app-DknjJDlO.js";
//#region resources/js/Pages/Company/Commissions/CommissionTabs.tsx
var import_jsx_runtime = require_jsx_runtime();
var TABS = [{
	key: "history",
	label: "History",
	href: "/company/commissions",
	icon: History
}, {
	key: "calculate",
	label: "Calculate",
	href: "/company/commissions/calculator",
	icon: Calculator
}];
function CommissionTabs() {
	const { url } = usePage();
	const isActive = (key, href) => {
		if (key === "history") return url === "/company/commissions" || /^\/company\/commissions\/\d+$/.test(url);
		return url === href || url.startsWith(`${href}/`);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex gap-1 overflow-x-auto rounded-xl border border-border bg-muted/20 p-1",
		children: TABS.map((tab) => {
			const Icon = tab.icon;
			const active = isActive(tab.key, tab.href);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
				href: tab.href,
				preserveScroll: true,
				className: cn("flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors", active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-3.5" }), tab.label]
			}, tab.key);
		})
	});
}
//#endregion
export { CommissionTabs as default };
