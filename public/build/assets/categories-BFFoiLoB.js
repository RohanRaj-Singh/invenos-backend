import { r as __exportAll } from "./react-DCO0ASPG.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { C as Package, g as ShoppingBag, h as ShoppingCart, j as Building2, p as Users } from "./app-CUDX3wc4.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Percent = createLucideIcon("percent", [
	["line", {
		x1: "19",
		x2: "5",
		y1: "5",
		y2: "19",
		key: "1x9vlm"
	}],
	["circle", {
		cx: "6.5",
		cy: "6.5",
		r: "2.5",
		key: "4mh3h7"
	}],
	["circle", {
		cx: "17.5",
		cy: "17.5",
		r: "2.5",
		key: "1mdrzq"
	}]
]);
//#endregion
//#region resources/js/Pages/Company/Settings/categories.tsx
var categories_exports = /* @__PURE__ */ __exportAll({
	SETTINGS_CATEGORIES: () => SETTINGS_CATEGORIES,
	settingsCategory: () => settingsCategory,
	visibleSettingsCategories: () => visibleSettingsCategories
});
var SETTINGS_CATEGORIES = [
	{
		id: "general",
		label: "General",
		description: "Business identity, contact details, currency, dates and timezone.",
		href: "/company/settings/general",
		icon: Building2,
		sections: ["Company profile", "Regional preferences"],
		visible: (can) => can("settings", "view")
	},
	{
		id: "sales",
		label: "Sales & POS",
		description: "Counter defaults, receipts and how sale numbers are issued.",
		href: "/company/settings/sales",
		icon: ShoppingCart,
		sections: [
			"POS preferences",
			"Receipts",
			"Sales numbering"
		],
		visible: (can) => can("settings", "view")
	},
	{
		id: "purchases",
		label: "Purchases",
		description: "How purchase bills are numbered and recorded.",
		href: "/company/settings/purchases",
		icon: ShoppingBag,
		sections: ["Purchase numbering"],
		visible: (can) => can("settings", "view")
	},
	{
		id: "inventory",
		label: "Inventory",
		description: "Stock behaviour and inventory defaults for this company.",
		href: "/company/settings/inventory",
		icon: Package,
		sections: [
			"Stock preferences",
			"Returns & accounting",
			"Production & costing"
		],
		visible: (can) => can("settings", "view")
	},
	{
		id: "employees",
		label: "Employees & Access",
		description: "People with access, their roles and per-employee capabilities.",
		href: "/company/employees",
		icon: Users,
		sections: [
			"Users & employees",
			"Roles",
			"Capabilities"
		],
		visible: (can) => can("employees", "manage"),
		match: ["/company/employees"]
	},
	{
		id: "commissions",
		label: "Commissions",
		description: "Commission rules, effective dates, enablement and approval.",
		href: "/company/settings/commissions",
		icon: Percent,
		sections: ["Commission rules", "Behaviour"],
		visible: (can) => can("commissions", "manage"),
		match: ["/company/commission-rules"]
	}
];
function visibleSettingsCategories(can) {
	return SETTINGS_CATEGORIES.filter((category) => category.visible(can));
}
function settingsCategory(id) {
	return SETTINGS_CATEGORIES.find((category) => category.id === id);
}
//#endregion
export { Percent as i, settingsCategory as n, visibleSettingsCategories as r, categories_exports as t };
