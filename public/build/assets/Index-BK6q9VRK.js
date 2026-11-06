import { t as require_jsx_runtime } from "./jsx-runtime-Do9val7F.js";
import { t as ArrowRight } from "./arrow-right-9hdyOHxm.js";
import { t as Button } from "./button-CTa7sOGP.js";
import { J as clearCompanyScopedClientState, Tt as Building2, jt as usePage, kt as router3, pt as Plus } from "./app-mJE1WbaE.js";
import { n as CardContent, t as Card } from "./card-1EYOepvR.js";
//#region resources/js/Pages/Workspace/Index.tsx
var import_jsx_runtime = require_jsx_runtime();
function WorkspaceIndexPage() {
	const { props } = usePage();
	const page = props;
	const organization = page.organization;
	const organizations = page.organizations ?? [];
	const companies = page.companies ?? [];
	const organizationPermissions = page.organizationPermissions ?? [];
	const adminOrganizations = organizations.filter((candidate) => candidate.is_admin);
	const canCreateCompany = Boolean(organization && (organizationPermissions.includes("organization.companies.create") || page.organizationAdmin && organizationPermissions.length === 0));
	const canChooseBusinessGroup = !page.organizationAdmin && adminOrganizations.length > 0;
	const businesses = organization ? companies.filter((company) => company.organization.id === organization.id) : companies;
	const showBusinessGroupName = !organization && organizations.length > 1;
	const openBusiness = (companyId) => {
		clearCompanyScopedClientState();
		router3.post("/company/switch", { company_id: companyId });
	};
	const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-start gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-5 text-primary" })
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-2xl font-semibold tracking-tight",
				children: "Welcome to Invenos"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted-foreground",
				children: "Choose a business to get started."
			})] })]
		}), businesses.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
			className: "flex flex-col items-center gap-3 px-6 py-12 text-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex size-11 items-center justify-center rounded-xl bg-muted",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-5 text-muted-foreground" })
			}), canCreateCompany ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-semibold",
					children: "No businesses yet"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "max-w-md text-sm text-muted-foreground",
					children: "Add your first business to start using Invenos."
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				className: "gap-2",
				onClick: () => router3.visit("/organization/companies"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), "Create business"]
			})] }) : canChooseBusinessGroup ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-semibold",
					children: "Choose a business group"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "max-w-md text-sm text-muted-foreground",
					children: "Select a business group to create or manage its businesses."
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				onClick: () => router3.visit("/organization/select"),
				children: "Choose business group"
			})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-sm font-semibold",
					children: "No business access yet"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "max-w-md text-sm text-muted-foreground",
					children: "Ask your business administrator to give you access to a business."
				})]
			})]
		}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
			children: businesses.map((business) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "flex flex-col gap-4 p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-w-0 items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-semibold text-primary",
						children: initials(business.name)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "truncate text-sm font-semibold",
							children: business.name
						}), showBusinessGroupName && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 truncate text-xs text-muted-foreground",
							children: business.organization.name
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					className: "w-full gap-2",
					onClick: () => openBusiness(business.id),
					children: ["Open business", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" })]
				})]
			}) }, business.id))
		})]
	});
}
//#endregion
export { WorkspaceIndexPage as default };
