import { i as router3, o as usePage } from "./index.esm-C1Lufhkg.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { M as Building2, T as House, w as LogOut } from "./app-BJLOGooy.js";
//#region resources/js/Pages/Company/NoCompany.tsx
var import_jsx_runtime = require_jsx_runtime();
function NoCompanyPage() {
	const { props } = usePage();
	const page = props;
	const user = page.auth?.user;
	const hasHomeAccess = page.organizationAdmin === true || (page.organizations ?? []).some((organization) => organization.is_admin) || (page.companies ?? []).length > 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-muted/30 p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md space-y-6 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-7 text-primary-foreground" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl font-semibold tracking-tight",
						children: "No business access yet"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-muted-foreground",
						children: [user?.name ? `${user.name}, ask` : "Ask", " your business administrator to give you access to a business."]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col justify-center gap-2 sm:flex-row",
					children: [hasHomeAccess && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						className: "gap-2",
						onClick: () => router3.visit("/workspace"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, { className: "size-4" }), "Go to Home"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						className: "gap-2",
						onClick: () => router3.post("/logout"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-4" }), "Sign out"]
					})]
				})
			]
		})
	});
}
NoCompanyPage.layout = (page) => page;
//#endregion
export { NoCompanyPage as default };
