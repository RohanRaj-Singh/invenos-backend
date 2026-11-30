import { i as router3 } from "./index.esm-C1Lufhkg.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { j as Building2 } from "./app-DknjJDlO.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
//#region resources/js/Pages/Organization/SelectOrganization.tsx
var import_jsx_runtime = require_jsx_runtime();
/**
* Organization picker for a user with more than one accessible business and no
* active organization context. Ordinary members may use this to reach companies
* they are authorized to access; organization administration remains admin-only.
*/
function SelectOrganizationPage({ organizations, currentOrganizationId }) {
	const choose = (organizationId) => {
		router3.post("/organization/switch", { organization_id: organizationId });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-2xl space-y-6 p-4 sm:p-6 lg:p-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-start gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-5 text-primary" })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-xl font-semibold tracking-tight",
				children: "Choose a business"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-0.5 text-sm text-muted-foreground",
				children: "Your account can access more than one business. Choose one to continue."
			})] })]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-2",
			children: organizations.map((organization) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => choose(organization.id),
				className: "w-full text-left",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					size: "sm",
					className: cn("transition-colors hover:border-ring", organization.id === currentOrganizationId && "border-primary/40"),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
						className: "flex items-center justify-between p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-medium",
								children: organization.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-xs text-muted-foreground",
								children: organization.code
							})]
						}), organization.id === currentOrganizationId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
							variant: "outline",
							className: "text-[10px]",
							children: "Current"
						})]
					})
				})
			}, organization.id))
		})]
	});
}
//#endregion
export { SelectOrganizationPage as default };
