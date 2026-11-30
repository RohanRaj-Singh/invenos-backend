import { i as router3, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as HardDrive } from "./hard-drive-C2e9MATt.js";
import { t as Info } from "./info-afhqMDHO.js";
import { t as ScrollText } from "./scroll-text-CZW1H2m8.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { N as Activity, _ as ShieldCheck, j as Building2, p as Users } from "./app-DknjJDlO.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
//#region resources/js/Pages/settings/Index.tsx
var import_jsx_runtime = require_jsx_runtime();
/**
* Installation-level System hub. Company settings live in each company's ERP.
* Every destination here is gated by the platform `settings.access` /
* `platform.admin` / `utilities.access` gates on the server.
*/
var GROUPS = [{
	title: "Administration",
	items: [
		{
			id: "organizations",
			label: "Businesses",
			desc: "Provision businesses on this installation",
			href: "/platform/organizations",
			icon: Building2,
			color: "text-violet-600"
		},
		{
			id: "companies",
			label: "Companies",
			desc: "All companies across every business",
			href: "/platform/companies",
			icon: Building2,
			color: "text-blue-600"
		},
		{
			id: "users",
			label: "Users",
			desc: "Global user directory",
			href: "/platform/users",
			icon: Users,
			color: "text-emerald-600"
		},
		{
			id: "admins",
			label: "Super admins",
			desc: "Platform administrators",
			href: "/platform/admins",
			icon: ShieldCheck,
			color: "text-amber-600"
		}
	]
}, {
	title: "Maintenance",
	items: [
		{
			id: "audit",
			label: "Audit Log",
			desc: "Installation-wide activity trail",
			href: "/utilities/audit-log",
			icon: ScrollText,
			color: "text-slate-600"
		},
		{
			id: "health",
			label: "System Health",
			desc: "Runtime and service status",
			href: "/utilities/system-health",
			icon: Activity,
			color: "text-rose-600"
		},
		{
			id: "backup",
			label: "Backup & Restore",
			desc: "Whole-installation backups",
			href: "/settings/backup",
			icon: HardDrive,
			color: "text-indigo-600"
		},
		{
			id: "about",
			label: "About System",
			desc: "Version, tech stack, and system information",
			href: "/settings/about",
			icon: Info,
			color: "text-slate-600"
		}
	]
}];
function SettingsDashboardPage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "System" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6",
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
					children: "Installation administration. Company settings live in each company's ERP."
				})
			] })]
		}), GROUPS.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "space-y-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-xs font-semibold uppercase tracking-wider text-muted-foreground",
				children: group.title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
				children: group.items.map((item) => {
					const Icon = item.icon;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => router3.visit(item.href),
						className: "w-full text-left group",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							size: "sm",
							className: "transition-all hover:shadow-md hover:border-primary/20 active:scale-[0.99] h-full",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
								className: "p-5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: cn("size-10 rounded-lg flex items-center justify-center shrink-0 bg-muted group-hover:bg-primary/10 transition-colors", item.color),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-5" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex-1 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-semibold",
											children: item.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-muted-foreground mt-0.5",
											children: item.desc
										})]
									})]
								})
							})
						})
					}, item.id);
				})
			})]
		}, group.title))]
	})] });
}
//#endregion
export { SettingsDashboardPage as default };
