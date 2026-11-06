import { a as __toESM, n as require_react, t as require_jsx_runtime } from "./jsx-runtime-Do9val7F.js";
import { t as createLucideIcon } from "./createLucideIcon-CtLNniWl.js";
import { t as Pencil } from "./pencil-BK1uT1Os.js";
import { t as Button } from "./button-CTa7sOGP.js";
import { At as useForm, Ct as Check, J as clearCompanyScopedClientState, Tt as Building2, jt as usePage, kt as router3, lt as Settings2, nt as X, pt as Plus } from "./app-mJE1WbaE.js";
import { n as CardContent, t as Card } from "./card-1EYOepvR.js";
import { t as Input } from "./input-DKAIH5Vk.js";
import { t as Badge } from "./badge-CFYtyx5n.js";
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
//#region resources/js/Pages/Organization/Companies.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var businessRoleLabel = (value) => {
	if (value === "admin") return "Administrator";
	if (value === "manager") return "Manager";
	if (value === "cashier") return "Cashier";
	return value;
};
function CompaniesPage() {
	const { props } = usePage();
	const page = props;
	const [editingId, setEditingId] = (0, import_react.useState)(null);
	const [managingId, setManagingId] = (0, import_react.useState)(null);
	const [showCompanyForm, setShowCompanyForm] = (0, import_react.useState)(false);
	const companyForm = useForm({
		name: "",
		code: "",
		legal_name: "",
		status: "active"
	});
	const memberForm = useForm({ members: [] });
	const managingCompany = (0, import_react.useMemo)(() => page.managedCompanies.find((company) => company.id === managingId) ?? null, [page.managedCompanies, managingId]);
	const selectedRoles = (0, import_react.useMemo)(() => {
		return new Map(memberForm.data.members.map((member) => [member.user_id, member.role]));
	}, [memberForm.data.members]);
	const resetCompanyForm = () => {
		setEditingId(null);
		setShowCompanyForm(false);
		companyForm.setData({
			name: "",
			code: "",
			legal_name: "",
			status: "active"
		});
		companyForm.clearErrors();
	};
	const startEdit = (company) => {
		setEditingId(company.id);
		setShowCompanyForm(true);
		companyForm.setData({
			name: company.name,
			code: company.code,
			legal_name: company.legal_name ?? "",
			status: company.status
		});
		companyForm.clearErrors();
	};
	const submitCompany = (event) => {
		event.preventDefault();
		if (editingId !== null) {
			companyForm.put(`/organization/companies/${editingId}`, {
				preserveScroll: true,
				onSuccess: resetCompanyForm
			});
			return;
		}
		companyForm.post("/organization/companies", {
			preserveScroll: true,
			onSuccess: resetCompanyForm
		});
	};
	const openMembers = (company) => {
		setManagingId(company.id);
		memberForm.setData({ members: company.members.map((member) => ({
			user_id: member.id,
			role: member.role
		})) });
		memberForm.clearErrors();
	};
	const toggleMember = (userId) => {
		if (memberForm.data.members.find((member) => member.user_id === userId)) {
			memberForm.setData("members", memberForm.data.members.filter((member) => member.user_id !== userId));
			return;
		}
		memberForm.setData("members", [...memberForm.data.members, {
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
	const submitMembers = (event) => {
		event.preventDefault();
		if (managingId === null) return;
		memberForm.post(`/organization/companies/${managingId}/members`, {
			preserveScroll: true,
			onSuccess: () => setManagingId(null)
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/10",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-5 text-blue-600" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl font-semibold tracking-tight",
						children: "Businesses"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-0.5 text-sm text-muted-foreground",
						children: [
							"Manage the businesses in ",
							page.organization.name,
							"."
						]
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					className: "gap-2",
					onClick: () => router3.visit("/organization"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings2, { className: "size-4" }), "Group settings"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-end justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold",
							children: "Your businesses"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-muted-foreground",
							children: "Open a business or manage who can access it."
						})] }), !showCompanyForm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							className: "gap-2",
							onClick: () => setShowCompanyForm(true),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), "Add business"]
						})]
					}),
					showCompanyForm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
						className: "space-y-4 p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm font-semibold",
							children: editingId === null ? "Add business" : "Edit business"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-xs text-muted-foreground",
							children: editingId === null ? "Create a business and become its first administrator." : "Update the business details."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: submitCompany,
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "mb-1.5 block text-xs font-medium",
											children: "Name"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: companyForm.data.name,
											onChange: (event) => companyForm.setData("name", event.target.value),
											placeholder: "e.g. Lahore Retail",
											"aria-invalid": !!companyForm.errors.name
										}),
										companyForm.errors.name && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-red-500",
											children: companyForm.errors.name
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "mb-1.5 block text-xs font-medium",
											children: "Short code"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: companyForm.data.code,
											onChange: (event) => companyForm.setData("code", event.target.value.toUpperCase()),
											placeholder: "e.g. LHR",
											"aria-invalid": !!companyForm.errors.code
										}),
										companyForm.errors.code && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-red-500",
											children: companyForm.errors.code
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "mb-1.5 block text-xs font-medium",
											children: "Legal name (optional)"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
											value: companyForm.data.legal_name,
											onChange: (event) => companyForm.setData("legal_name", event.target.value),
											placeholder: "Registered legal name",
											"aria-invalid": !!companyForm.errors.legal_name
										}),
										companyForm.errors.legal_name && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-red-500",
											children: companyForm.errors.legal_name
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "mb-1.5 block text-xs font-medium",
											children: "Status"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: companyForm.data.status,
											onChange: (event) => companyForm.setData("status", event.target.value),
											className: "h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "active",
												children: "Active"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "inactive",
												children: "Inactive"
											})]
										}),
										companyForm.errors.status && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-xs text-red-500",
											children: companyForm.errors.status
										})
									] })
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									variant: "outline",
									onClick: resetCompanyForm,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" }), "Cancel"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "submit",
									disabled: companyForm.processing,
									children: [editingId === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "size-4" }), editingId === null ? "Create business" : "Save changes"]
								})]
							})]
						})]
					}) }),
					page.managedCompanies.length === 0 ? !showCompanyForm && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
						className: "flex flex-col items-center gap-3 py-10 text-center",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "No businesses yet."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: () => setShowCompanyForm(true),
							children: "Add your first business"
						})]
					}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3",
						children: page.managedCompanies.map((company) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							size: "sm",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
								className: "space-y-4 p-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
														className: "truncate text-sm font-semibold",
														children: company.name
													}),
													company.is_current && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
														variant: "outline",
														className: "text-[10px]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "mr-0.5 size-3" }), "Current"]
													}),
													company.status === "inactive" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
														variant: "outline",
														className: "border-amber-200 text-[10px] text-amber-700",
														children: "Inactive"
													})
												]
											}),
											company.legal_name && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "mt-1 text-xs text-muted-foreground",
												children: company.legal_name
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
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [
											company.is_member && !company.is_current && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												type: "button",
												size: "sm",
												onClick: () => router3.post("/company/switch", { company_id: company.id }, { onSuccess: () => clearCompanyScopedClientState() }),
												children: "Open business"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "outline",
												size: "sm",
												onClick: () => startEdit(company),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "size-3.5" }), "Edit"]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												type: "button",
												variant: "outline",
												size: "sm",
												onClick: () => openMembers(company),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCog, { className: "size-3.5" }), "Manage access"]
											})
										]
									})]
								}), company.members.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-1.5",
									children: company.members.map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Badge, {
										variant: "secondary",
										className: "text-[10px]",
										children: [
											member.name,
											" · ",
											businessRoleLabel(member.role)
										]
									}, member.id))
								})]
							})
						}, company.id))
					})
				]
			}),
			managingCompany && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					className: "text-base font-semibold",
					children: ["People with access to ", managingCompany.name]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-xs text-muted-foreground",
					children: "Choose who can use this business and what they can do."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
					className: "p-5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: submitMembers,
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-border rounded-lg border border-border",
								children: page.users.map((user) => {
									const selectedRole = selectedRoles.get(user.id);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "flex min-w-0 items-center gap-3",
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
											className: "h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring disabled:opacity-40 sm:w-44",
											"aria-label": `Business role for ${user.name}`,
											children: page.roles.map((role) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: role.value,
												children: businessRoleLabel(role.value)
											}, role.value))
										})]
									}, user.id);
								})
							}),
							memberForm.errors.members && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-red-500",
								children: memberForm.errors.members
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Each business needs at least one administrator."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									onClick: () => setManagingId(null),
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "submit",
									disabled: memberForm.processing,
									children: "Save access"
								})]
							})
						]
					})
				}) })]
			})
		]
	});
}
//#endregion
export { CompaniesPage as default };
