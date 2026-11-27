import { n as Link_default, o as usePage } from "./index.esm-C1Lufhkg.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { j as Calculator } from "./app-BJLOGooy.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var History = createLucideIcon("history", [
	["path", {
		d: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",
		key: "1357e3"
	}],
	["path", {
		d: "M3 3v5h5",
		key: "1xhq8a"
	}],
	["path", {
		d: "M12 7v5l4 2",
		key: "1fdv2h"
	}]
]);
//#endregion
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
