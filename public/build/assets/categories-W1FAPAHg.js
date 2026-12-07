import { r as __exportAll } from "./react-DCO0ASPG.js";
import { t as Percent } from "./percent-BlfOYvA_.js";
import { t as Printer } from "./printer-SCaoHvv-.js";
import { N as Building2, _ as ShoppingBag, g as ShoppingCart, m as Users, w as Package } from "./app-FcS__GHb.js";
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
		id: "printing",
		label: "Printing & Documents",
		description: "Print profiles, paper sizes, branding and what each document shows.",
		href: "/company/settings/printing",
		icon: Printer,
		sections: [
			"Document types",
			"Print profiles",
			"Document contents"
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
export { settingsCategory as n, visibleSettingsCategories as r, categories_exports as t };
