import { i as router3, o as usePage, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as ArrowRight } from "./arrow-right-BaJB_osx.js";
import { r as visibleSettingsCategories } from "./categories-B0KGFY-D.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { d as useAuth, v as Settings2 } from "./app-DknjJDlO.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
//#region resources/js/Pages/Company/Settings.tsx
var import_jsx_runtime = require_jsx_runtime();
function CompanySettingsPage() {
	const { props } = usePage();
	const { can } = useAuth();
	const company = props.company;
	const categories = visibleSettingsCategories(can);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Settings" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-start gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings2, { className: "size-5 text-primary" })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight",
					children: "Settings"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-0.5 text-sm text-muted-foreground",
					children: [
						"Manage ",
						company?.name ? `${company.name}'s` : "your company's",
						" preferences and configuration."
					]
				}),
				company?.business_type_label && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-[11px] text-muted-foreground",
					children: ["Business type: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium text-foreground",
						children: company.business_type_label
					})]
				})
			] })]
		}), categories.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
			className: "py-10 text-center text-sm text-muted-foreground",
			children: "No settings are available for your access level."
		}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
			children: categories.map((category) => {
				const Icon = category.icon;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => router3.visit(category.href),
					className: "group w-full text-left",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						className: "h-full transition-colors hover:border-ring hover:shadow-sm",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
							className: "flex items-start gap-3 p-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "min-w-0 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sm font-semibold",
											children: category.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-1 block text-xs text-muted-foreground",
										children: category.description
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "mt-2 block text-[11px] text-muted-foreground/80",
										children: [
											category.sections.length,
											" ",
											category.sections.length === 1 ? "section" : "sections",
											" · ",
											category.sections.join(" · ")
										]
									})
								]
							})]
						})
					})
				}, category.id);
			})
		})]
	})] });
}
//#endregion
export { CompanySettingsPage as default };
