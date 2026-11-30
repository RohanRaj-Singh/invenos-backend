import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, o as usePage } from "./index.esm-C1Lufhkg.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as Check } from "./check-BFfFFZZu.js";
import { t as UserPlus } from "./user-plus-ChzjDGQa.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { j as Building2, p as Users } from "./app-CUDX3wc4.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Shield = createLucideIcon("shield", [["path", {
	d: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z",
	key: "oel41y"
}]]);
//#endregion
//#region resources/js/Pages/Organization/Members.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var roleLabel = (value) => {
	if (value === "owner") return "Owner";
	if (value === "admin") return "Group admin";
	if (value === "member") return "Team member";
	return value;
};
var statusLabel = (value) => {
	if (value === "active") return "Active";
	if (value === "suspended") return "Paused";
	if (value === "revoked") return "Removed";
	return value;
};
function OrganizationMembersPage(props) {
	const { props: pageProps } = usePage();
	const credentials = pageProps.flash?.initial_credentials;
	const [transferTo, setTransferTo] = (0, import_react.useState)("");
	const activeMembers = props.members.filter((member) => member.status === "active" && member.id !== props.currentUserId);
	const transferOwner = () => {
		if (!transferTo) return;
		const target = props.members.find((member) => member.id === Number(transferTo));
		if (!target) return;
		if (!window.confirm(`Transfer ownership to ${target.name}? You will become a group admin.`)) return;
		router3.post("/organization/owner", { user_id: target.id }, {
			preserveScroll: true,
			onSuccess: () => setTransferTo("")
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
						className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600/10",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-5 text-indigo-600" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-xl font-semibold tracking-tight",
							children: "People"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-0.5 text-sm text-muted-foreground",
							children: [
								"Manage who can access ",
								props.organization.name,
								" and its businesses."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 text-xs text-muted-foreground",
							children: [
								props.members.length,
								" ",
								props.members.length === 1 ? "person" : "people"
							]
						})
					] })]
				}), props.canCreateMember && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					className: "gap-2",
					onClick: () => router3.visit("/organization/members/create"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "size-4" }), "Add person"]
				})]
			}),
			credentials && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				className: "border-emerald-200 bg-emerald-50/60",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "space-y-2 p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold text-emerald-900",
							children: "Account created"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-emerald-800",
							children: "Share these credentials privately. The password is shown once and is not stored in plain text."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-2 text-xs text-emerald-900 sm:grid-cols-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Email:" }),
									" ",
									credentials.email
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Username:" }),
									" ",
									credentials.username
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Password:" }),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
										className: "rounded bg-white/70 px-1 py-0.5",
										children: credentials.password
									})
								] })
							]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-3",
				children: props.members.map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MemberCard, {
					member,
					roles: props.roles,
					statuses: props.statuses,
					isSelf: member.id === props.currentUserId
				}, member.id))
			}),
			props.canTransferOwner && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Transfer ownership"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-xs text-muted-foreground",
					children: "The new owner receives full authority for this business. You will remain a business admin."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "flex flex-col gap-3 p-5 sm:flex-row sm:items-end",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "mb-1.5 block text-xs font-medium",
							children: "New owner"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: transferTo,
							onChange: (event) => setTransferTo(event.target.value),
							className: "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Select an active person"
							}), activeMembers.map((member) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: member.id,
								children: [
									member.name,
									" (@",
									member.username,
									")"
								]
							}, member.id))]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "button",
						variant: "outline",
						onClick: transferOwner,
						disabled: !transferTo,
						className: "gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "size-4" }), "Transfer ownership"]
					})]
				}) })]
			})
		]
	});
}
function MemberCard({ member, roles, statuses, isSelf }) {
	const [role, setRole] = (0, import_react.useState)(member.role);
	const [status, setStatus] = (0, import_react.useState)(member.status);
	const changed = role !== member.role || status !== member.status;
	const ownerLocked = member.role === "owner";
	const save = () => {
		router3.put(`/organization/members/${member.id}`, {
			role,
			status
		}, { preserveScroll: true });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		size: "sm",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
			className: "space-y-4 p-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-w-0 items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: cn("flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold", member.role === "owner" ? "bg-amber-100 text-amber-700" : "bg-muted text-muted-foreground"),
						children: member.name.charAt(0).toUpperCase()
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate text-sm font-medium",
										children: member.name
									}),
									isSelf && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
										variant: "outline",
										className: "text-[9px]",
										children: "You"
									}),
									member.role === "owner" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Shield, { className: "size-3 text-amber-600" })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "truncate text-xs text-muted-foreground",
								children: ["@", member.username]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-xs text-muted-foreground",
								children: member.email
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-2 sm:flex sm:items-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: role,
							onChange: (event) => setRole(event.target.value),
							disabled: isSelf || ownerLocked,
							"aria-label": `Access level for ${member.name}`,
							className: "h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring disabled:opacity-50",
							children: roles.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: option.value,
								children: roleLabel(option.value)
							}, option.value))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: status,
							onChange: (event) => setStatus(event.target.value),
							disabled: isSelf || ownerLocked,
							"aria-label": `Status for ${member.name}`,
							className: "h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring disabled:opacity-50",
							children: statuses.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: option.value,
								children: statusLabel(option.value)
							}, option.value))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "button",
							size: "sm",
							variant: "outline",
							disabled: !changed || isSelf || ownerLocked,
							onClick: save,
							className: "col-span-2 gap-1.5 sm:col-span-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3.5" }), "Save"]
						})
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium text-foreground",
						children: "Businesses"
					}),
					member.companies.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "No business access" }) : member.companies.map((company) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-3" }), company.name]
					}, company.id)),
					member.joined_at && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "sm:ml-auto",
						children: ["Joined ", new Date(member.joined_at).toLocaleDateString()]
					})
				]
			})]
		})
	});
}
//#endregion
export { OrganizationMembersPage as default };
