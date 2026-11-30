import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { a as useForm, i as router3, o as usePage, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as ArrowRight } from "./arrow-right-BaJB_osx.js";
import { t as Check } from "./check-BFfFFZZu.js";
import { t as Pencil } from "./pencil-CSxonttV.js";
import { t as X } from "./x-BQUS0s1U.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { n as DialogContent, t as Dialog } from "./dialog-B8MYY4ET.js";
import { C as Package, N as Activity, S as Plus, _ as ShieldCheck, j as Building2, p as Users, u as clearCompanyScopedClientState, v as Settings2 } from "./app-DknjJDlO.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Input } from "./input-DQnCTMKP.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var UserCog = createLucideIcon("user-cog", [
	["path", {
		d: "M10 15H6a4 4 0 0 0-4 4v2",
		key: "1nfge6"
	}],
	["path", {
		d: "m14.305 16.53.923-.382",
		key: "1itpsq"
	}],
	["path", {
		d: "m15.228 13.852-.923-.383",
		key: "eplpkm"
	}],
	["path", {
		d: "m16.852 12.228-.383-.923",
		key: "13v3q0"
	}],
	["path", {
		d: "m16.852 17.772-.383.924",
		key: "1i8mnm"
	}],
	["path", {
		d: "m19.148 12.228.383-.923",
		key: "1q8j1v"
	}],
	["path", {
		d: "m19.53 18.696-.382-.924",
		key: "vk1qj3"
	}],
	["path", {
		d: "m20.772 13.852.924-.383",
		key: "n880s0"
	}],
	["path", {
		d: "m20.772 16.148.924.383",
		key: "1g6xey"
	}],
	["circle", {
		cx: "18",
		cy: "15",
		r: "3",
		key: "gjjjvw"
	}],
	["circle", {
		cx: "9",
		cy: "7",
		r: "4",
		key: "nufk8"
	}]
]);
//#endregion
//#region resources/js/Pages/Workspace/Index.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var roleLabel = (value) => {
	if (value === "admin") return "Administrator";
	if (value === "manager") return "Manager";
	if (value === "cashier") return "Cashier";
	return value;
};
function WorkspaceHubPage() {
	const { props } = usePage();
	const page = props;
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [showCompanyForm, setShowCompanyForm] = (0, import_react.useState)(false);
	const [showOrganizationForm, setShowOrganizationForm] = (0, import_react.useState)(false);
	const [accessCompany, setAccessCompany] = (0, import_react.useState)(null);
	const organizationForm = useForm({
		name: "",
		code: ""
	});
	const companyForm = useForm({
		name: "",
		code: "",
		legal_name: "",
		status: "active",
		business_type: "retail"
	});
	const memberForm = useForm({ members: [] });
	const companies = page.managedCompanies ?? [];
	const currentCompany = companies.find((company) => company.id === page.currentCompanyId) ?? null;
	const selectedRoles = (0, import_react.useMemo)(() => new Map(memberForm.data.members.map((member) => [member.user_id, member.role])), [memberForm.data.members]);
	const isPlatformAdmin = page.canUseSystem === true;
	const openCompany = (companyId) => {
		clearCompanyScopedClientState();
		router3.post("/company/switch", { company_id: companyId });
	};
	const startOrganization = () => {
		organizationForm.setData({
			name: "",
			code: ""
		});
		organizationForm.clearErrors();
		setShowOrganizationForm(true);
	};
	const submitOrganization = (event) => {
		event.preventDefault();
		organizationForm.post("/workspace/organization", {
			preserveScroll: true,
			onSuccess: () => {
				setShowOrganizationForm(false);
				organizationForm.reset();
			}
		});
	};
	const startCreate = () => {
		setEditing(null);
		companyForm.setData({
			name: "",
			code: "",
			legal_name: "",
			status: "active",
			business_type: "retail"
		});
		companyForm.clearErrors();
		setShowCompanyForm(true);
	};
	const startEdit = (company) => {
		setEditing(company);
		companyForm.setData({
			name: company.name,
			code: company.code,
			legal_name: company.legal_name ?? "",
			status: company.status,
			business_type: company.business_type
		});
		companyForm.clearErrors();
		setShowCompanyForm(true);
	};
	const closeCompanyForm = () => {
		setEditing(null);
		setShowCompanyForm(false);
		companyForm.clearErrors();
	};
	const submitCompany = (event) => {
		event.preventDefault();
		if (editing) {
			companyForm.put(`/organization/companies/${editing.id}`, {
				preserveScroll: true,
				onSuccess: closeCompanyForm
			});
			return;
		}
		companyForm.post("/organization/companies", {
			preserveScroll: true,
			onSuccess: closeCompanyForm
		});
	};
	const openAccess = (company) => {
		setAccessCompany(company);
		memberForm.setData({ members: company.members.map((member) => ({
			user_id: member.id,
			role: member.role
		})) });
		memberForm.clearErrors();
	};
	const toggleMember = (userId) => {
		const existing = memberForm.data.members.find((member) => member.user_id === userId);
		memberForm.setData("members", existing ? memberForm.data.members.filter((member) => member.user_id !== userId) : [...memberForm.data.members, {
			user_id: userId,
			role: "cashier"
		}]);
	};
	const setMemberRole = (userId, role) => {
		memberForm.setData("members", memberForm.data.members.map((member) => member.user_id === userId ? {
			...member,
			role
		} : member));
	};
	const submitAccess = (event) => {
		event.preventDefault();
		if (!accessCompany) return;
		memberForm.post(`/organization/companies/${accessCompany.id}/members`, {
			preserveScroll: true,
			onSuccess: () => setAccessCompany(null)
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Workspace" }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-5 text-primary" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-2xl font-semibold tracking-tight",
							children: page.organization?.name ?? "Set up your business"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 text-sm text-muted-foreground",
							children: [!page.organization ? "Create your business, then add your first company." : companies.length === 0 ? "No companies yet." : `${companies.length} ${companies.length === 1 ? "company" : "companies"}`, currentCompany ? ` · working in ${currentCompany.name}` : ""]
						})] })]
					}), page.canCreateCompany && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						className: "gap-2",
						onClick: startCreate,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), "New company"]
					})]
				}),
				!page.organization ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "flex flex-col items-center gap-3 px-6 py-12 text-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex size-11 items-center justify-center rounded-xl bg-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-5 text-muted-foreground" })
					}), page.canCreateOrganization ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold",
							children: "Create your business"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "max-w-md text-sm text-muted-foreground",
							children: "An organization is your business. You will add your first company next."
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						className: "gap-2",
						onClick: startOrganization,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), "Create business"]
					})] }) : page.canSelectOrganization ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold",
							children: "Choose a business"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "max-w-md text-sm text-muted-foreground",
							children: "You have access to more than one business. Choose one to continue."
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						className: "gap-2",
						onClick: () => router3.visit("/organization/select"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4" }), "Choose business"]
					})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold",
							children: "No business access yet"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "max-w-md text-sm text-muted-foreground",
							children: "Ask an administrator to invite you to a business."
						})]
					})]
				}) }) : companies.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "flex flex-col items-center gap-3 px-6 py-12 text-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex size-11 items-center justify-center rounded-xl bg-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-5 text-muted-foreground" })
					}), page.canCreateCompany ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold",
							children: "Create your first company"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "max-w-md text-sm text-muted-foreground",
							children: "Your business is ready. Add a company to enter the operational workspace."
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						className: "gap-2",
						onClick: startCreate,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), "Create company"]
					})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold",
							children: "No company access yet"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "max-w-md text-sm text-muted-foreground",
							children: "Ask your business administrator to give you access to a company."
						})]
					})]
				}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-1 gap-3 sm:grid-cols-2",
					children: companies.map((company) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						size: "sm",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
							className: "flex h-full flex-col gap-4 p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
													className: "truncate text-sm font-semibold",
													children: company.name
												}),
												company.is_current && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
													variant: "outline",
													className: "text-[10px]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "mr-0.5 size-3" }), " Current"]
												}),
												company.status === "inactive" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
													variant: "outline",
													className: "border-amber-200 text-[10px] text-amber-700",
													children: "Inactive"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
													variant: "secondary",
													className: "text-[10px]",
													children: company.business_type_label
												}),
												company.my_role && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[10px] text-muted-foreground",
													children: ["You: ", roleLabel(company.my_role)]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 truncate text-xs text-muted-foreground",
											children: [company.code, company.legal_name ? ` · ${company.legal_name}` : ""]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-xs text-muted-foreground",
											children: [
												company.members.length,
												" ",
												company.members.length === 1 ? "person" : "people",
												" with access"
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-auto flex flex-wrap items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											size: "sm",
											className: "gap-1.5",
											onClick: () => openCompany(company.id),
											disabled: !company.is_member,
											children: [company.is_current ? "Continue" : "Open", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-3.5" })]
										}),
										page.canManageCompanyAccess && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											variant: "outline",
											size: "sm",
											className: "gap-1.5",
											onClick: () => openAccess(company),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCog, { className: "size-3.5" }), "Access"]
										}),
										page.canCreateCompany && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
											type: "button",
											variant: "ghost",
											size: "sm",
											className: "gap-1.5",
											onClick: () => startEdit(company),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "size-3.5" }), "Edit"]
										})
									]
								}),
								company.members.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap gap-1",
									children: [company.members.slice(0, 4).map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
										variant: "secondary",
										className: "text-[10px]",
										children: member.name
									}, member.id)), company.members.length > 4 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
										variant: "secondary",
										className: "text-[10px]",
										children: ["+", company.members.length - 4]
									})]
								})
							]
						})
					}, company.id))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-semibold",
						children: "Manage"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4",
						children: [
							page.organizationAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HubLink, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-4" }),
								label: "Team",
								description: "People and access",
								href: "/organization/members"
							}),
							page.catalogManage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HubLink, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, { className: "size-4" }),
								label: "Products",
								description: "Shared catalog",
								href: "/workspace/catalog/products"
							}),
							page.organizationAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HubLink, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "size-4" }),
								label: "Activity",
								description: "Recent changes",
								href: "/organization/audit"
							}),
							page.organizationAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HubLink, {
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings2, { className: "size-4" }),
								label: "Business details",
								description: "Name, currency, contact",
								href: "/organization"
							})
						]
					})]
				}),
				isPlatformAdmin && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
						className: "flex items-center gap-1.5 text-sm font-semibold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-3.5 text-muted-foreground" }), "System"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HubLink, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-4" }),
							label: "System",
							description: "Administration and maintenance",
							href: "/settings"
						})
					})]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: showOrganizationForm,
			onOpenChange: setShowOrganizationForm,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
				className: "sm:max-w-md",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: submitOrganization,
					className: "space-y-4 p-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold",
							children: "Create your business"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-muted-foreground",
							children: "This is your organization. You can add your first company immediately after."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Business name",
							htmlFor: "organization-name",
							error: organizationForm.errors.name,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: "organization-name",
								value: organizationForm.data.name,
								onChange: (event) => organizationForm.setData("name", event.target.value),
								placeholder: "e.g. Invenos Retail",
								autoFocus: true
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Short code (optional)",
							htmlFor: "organization-code",
							error: organizationForm.errors.code,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: "organization-code",
								value: organizationForm.data.code,
								onChange: (event) => organizationForm.setData("code", event.target.value.toUpperCase()),
								placeholder: "Generated from the name if empty",
								className: "font-mono"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								onClick: () => setShowOrganizationForm(false),
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								disabled: organizationForm.processing,
								className: "gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), organizationForm.processing ? "Creating…" : "Create business"]
							})]
						})
					]
				})
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: showCompanyForm,
			onOpenChange: (open) => {
				if (!open) closeCompanyForm();
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
				className: "sm:max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: submitCompany,
					className: "space-y-4 p-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold",
							children: editing ? "Edit company" : "New company"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-muted-foreground",
							children: editing ? "Update this company’s details." : "Create a company and become its first administrator."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Name",
									htmlFor: "company-name",
									error: companyForm.errors.name,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										id: "company-name",
										value: companyForm.data.name,
										onChange: (event) => companyForm.setData("name", event.target.value),
										placeholder: "e.g. Lahore Retail"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Short code",
									htmlFor: "company-code",
									error: companyForm.errors.code,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										id: "company-code",
										value: companyForm.data.code,
										onChange: (event) => companyForm.setData("code", event.target.value.toUpperCase()),
										placeholder: "e.g. LHR",
										className: "font-mono"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Legal name (optional)",
									htmlFor: "company-legal-name",
									error: companyForm.errors.legal_name,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										id: "company-legal-name",
										value: companyForm.data.legal_name,
										onChange: (event) => companyForm.setData("legal_name", event.target.value),
										placeholder: "Registered legal name"
									})
								}),
								editing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Status",
									htmlFor: "company-status",
									error: companyForm.errors.status,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										id: "company-status",
										value: companyForm.data.status,
										onChange: (event) => companyForm.setData("status", event.target.value),
										className: "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "active",
											children: "Active"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "inactive",
											children: "Inactive"
										})]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Field, {
									label: "Business type",
									htmlFor: "company-business-type",
									error: companyForm.errors.business_type,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										id: "company-business-type",
										value: companyForm.data.business_type,
										onChange: (event) => companyForm.setData("business_type", event.target.value),
										disabled: !!editing && !editing.can_change_business_type,
										className: "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring disabled:opacity-50",
										children: page.businessTypes.map((type) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: type.value,
											children: type.label
										}, type.value))
									}), !!editing && !editing.can_change_business_type && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-[11px] text-muted-foreground",
										children: "Business type is locked after operational documents exist."
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "button",
								variant: "outline",
								onClick: closeCompanyForm,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }), " Cancel"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								disabled: companyForm.processing,
								children: [editing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), editing ? "Save changes" : "Create company"]
							})]
						})
					]
				})
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: accessCompany !== null,
			onOpenChange: (open) => {
				if (!open) setAccessCompany(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
				className: "sm:max-w-lg",
				children: accessCompany && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: submitAccess,
					className: "space-y-4 p-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "text-base font-semibold",
							children: ["Who can access ", accessCompany.name]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-muted-foreground",
							children: "Choose who can use this company and what they can do."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "max-h-[22rem] divide-y divide-border overflow-y-auto rounded-lg border border-border",
							children: [page.users.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "p-4 text-xs text-muted-foreground",
								children: "Invite people to the business first, then give them company access."
							}), page.users.map((user) => {
								const selectedRole = selectedRoles.get(user.id);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3 p-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex min-w-0 flex-1 items-center gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: selectedRole !== void 0,
											onChange: () => toggleMember(user.id),
											className: "size-4 rounded border-input accent-primary"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "block truncate text-sm font-medium",
												children: user.name
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "block truncate text-xs text-muted-foreground",
												children: [
													"@",
													user.username,
													!user.active && " · inactive"
												]
											})]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: selectedRole ?? "cashier",
										onChange: (event) => setMemberRole(user.id, event.target.value),
										disabled: selectedRole === void 0,
										"aria-label": `Role for ${user.name}`,
										className: "h-8 w-28 shrink-0 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring disabled:opacity-40",
										children: page.roles.map((role) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: role.value,
											children: roleLabel(role.value)
										}, role.value))
									})]
								}, user.id);
							})]
						}),
						memberForm.errors.members && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-red-500",
							children: memberForm.errors.members
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: "Each company needs at least one administrator."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								onClick: () => setAccessCompany(null),
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								disabled: memberForm.processing,
								children: "Save access"
							})]
						})
					]
				})
			})
		})
	] });
}
function HubLink({ icon, label, description, href }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick: () => router3.visit(href),
		className: "flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-ring hover:bg-muted/40",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground",
			children: icon
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "block truncate text-xs font-medium",
				children: label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "block truncate text-[11px] text-muted-foreground",
				children: description
			})]
		})]
	});
}
function Field({ label, htmlFor, error, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			htmlFor,
			className: "mb-1.5 block text-xs font-medium",
			children: label
		}),
		children,
		error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 text-xs text-red-500",
			children: error
		})
	] });
}
//#endregion
export { WorkspaceHubPage as default };
