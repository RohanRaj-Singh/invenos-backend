import { a as useForm, i as router3, o as usePage } from "./index.esm-C1Lufhkg.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as Mail } from "./mail-sKGIvkEn.js";
import { t as X } from "./x-BQUS0s1U.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { S as Plus } from "./app-BJLOGooy.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
import { t as Input } from "./input-DfSvmF-A.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Copy = createLucideIcon("copy", [["rect", {
	width: "14",
	height: "14",
	x: "8",
	y: "8",
	rx: "2",
	ry: "2",
	key: "17jyea"
}], ["path", {
	d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
	key: "zix9uf"
}]]);
//#endregion
//#region resources/js/Pages/Organization/Invitations.tsx
var import_jsx_runtime = require_jsx_runtime();
var roleLabel = (value) => {
	if (value === "owner") return "Owner";
	if (value === "admin") return "Group admin";
	if (value === "member") return "Team member";
	return value;
};
var businessRoleLabel = (value) => {
	if (value === "admin") return "Administrator";
	if (value === "manager") return "Manager";
	if (value === "cashier") return "Cashier";
	return value ?? "Team member";
};
var statusLabel = (status) => {
	if (status === "pending") return "Pending";
	if (status === "accepted") return "Accepted";
	if (status === "expired") return "Expired";
	if (status === "revoked") return "Revoked";
	return status;
};
function OrganizationInvitationsPage(props) {
	const { props: pageProps } = usePage();
	const invitationUrl = pageProps.flash?.invitation_url;
	const form = useForm({
		email: "",
		role: "member",
		company_id: "",
		company_role: ""
	});
	const submit = (event) => {
		event.preventDefault();
		form.post("/organization/invitations", {
			preserveScroll: true,
			onSuccess: () => form.reset("email", "company_id", "company_role")
		});
	};
	const revoke = (invitation) => {
		if (!window.confirm(`Revoke the invitation for ${invitation.email}?`)) return;
		router3.post(`/organization/invitations/${invitation.id}/revoke`, {}, { preserveScroll: true });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-600/10",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "size-5 text-teal-600" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight",
					children: "Invite People"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-0.5 text-sm text-muted-foreground",
					children: [
						"Invite someone to ",
						props.organization.name,
						" and choose what they can access."
					]
				})] })]
			}),
			invitationUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "border-emerald-200 bg-emerald-50/60",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "space-y-2 p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-sm font-medium text-emerald-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-4" }), "Invitation link"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-2 sm:flex-row",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								readOnly: true,
								value: invitationUrl,
								className: "h-9 flex-1 rounded-lg border border-emerald-200 bg-white px-3 text-xs text-emerald-900"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								className: "border-emerald-200 bg-white text-emerald-800",
								onClick: () => navigator.clipboard?.writeText(invitationUrl),
								children: "Copy link"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-emerald-700",
							children: "If email delivery is unavailable, share this link directly."
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Invite someone"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-xs text-muted-foreground",
					children: "The invitation expires after seven days."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
					className: "p-5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: submit,
						className: "space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Email",
									error: form.errors.email,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "email",
										value: form.data.email,
										onChange: (event) => form.setData("email", event.target.value),
										placeholder: "person@example.com"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Access level",
									error: form.errors.role,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: form.data.role,
										onChange: (event) => form.setData("role", event.target.value),
										className: "h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
										children: props.roles.map((role) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: role.value,
											children: roleLabel(role.value)
										}, role.value))
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Business access (optional)",
									error: form.errors.company_id,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: form.data.company_id,
										onChange: (event) => {
											form.setData("company_id", event.target.value);
											if (!event.target.value) form.setData("company_role", "");
										},
										className: "h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "No business access"
										}), props.companies.map((company) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: company.id,
											children: company.name
										}, company.id))]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Business role",
									error: form.errors.company_role,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: form.data.company_role,
										onChange: (event) => form.setData("company_role", event.target.value),
										disabled: !form.data.company_id,
										className: "h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring disabled:opacity-40",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Select business role"
										}), props.companyRoles.map((role) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: role.value,
											children: businessRoleLabel(role.value)
										}, role.value))]
									})
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								disabled: form.processing,
								className: "gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), "Send invitation"]
							})
						})]
					})
				}) })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Invitations"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-xs text-muted-foreground",
					children: "Pending and recent invitations."
				})] }), props.invitations.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
					className: "px-6 py-12 text-center text-sm text-muted-foreground",
					children: "No invitations yet."
				}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3",
					children: props.invitations.map((invitation) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						size: "sm",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
							className: "space-y-3 p-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "truncate text-sm font-medium",
												children: invitation.email
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
												variant: "outline",
												className: cn("text-[10px]", invitation.status === "pending" && "border-amber-200 bg-amber-50 text-amber-700", invitation.status === "accepted" && "border-emerald-200 bg-emerald-50 text-emerald-700", invitation.status === "expired" && "border-slate-200 bg-slate-50 text-slate-600", invitation.status === "revoked" && "border-red-200 bg-red-50 text-red-700"),
												children: statusLabel(invitation.status)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-xs text-muted-foreground",
											children: [
												"Access: ",
												roleLabel(invitation.role),
												invitation.company && ` · ${invitation.company.name} · ${businessRoleLabel(invitation.company_role)}`
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 text-xs text-muted-foreground",
											children: [
												"Expires ",
												new Date(invitation.expires_at).toLocaleString(),
												invitation.invited_by && ` · Invited by ${invitation.invited_by}`
											]
										})
									]
								}), invitation.accepted_at === null && invitation.revoked_at === null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									size: "sm",
									variant: "outline",
									onClick: () => revoke(invitation),
									className: "gap-1.5 text-red-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" }), "Revoke"]
								})]
							})
						})
					}, invitation.id))
				})]
			})
		]
	});
}
function Field({ label, error, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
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
export { OrganizationInvitationsPage as default };
