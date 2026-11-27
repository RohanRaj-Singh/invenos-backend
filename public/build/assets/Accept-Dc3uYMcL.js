import { a as useForm, i as router3 } from "./index.esm-C1Lufhkg.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as Mail } from "./mail-sKGIvkEn.js";
import { t as ShieldAlert } from "./shield-alert-DWM_zc33.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { M as Building2, k as Check } from "./app-BJLOGooy.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Input } from "./input-DfSvmF-A.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var LogIn = createLucideIcon("log-in", [
	["path", {
		d: "m10 17 5-5-5-5",
		key: "1bsop3"
	}],
	["path", {
		d: "M15 12H3",
		key: "6jk70r"
	}],
	["path", {
		d: "M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4",
		key: "u53s6r"
	}]
]);
//#endregion
//#region resources/js/Pages/Invitations/Accept.tsx
var import_jsx_runtime = require_jsx_runtime();
function AcceptInvitationPage(props) {
	const form = useForm({
		name: "",
		username: "",
		password: "",
		password_confirmation: ""
	});
	const submit = (event) => {
		event.preventDefault();
		form.post(`/invitations/${props.token}`, { preserveScroll: true });
	};
	const acceptAsExisting = () => {
		router3.post(`/invitations/${props.token}`, {}, { preserveScroll: true });
	};
	const mismatchedUser = props.authenticatedEmail !== null && !props.matchesAuthenticatedUser;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex min-h-screen items-center justify-center bg-muted/30 p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-lg space-y-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "size-7" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl font-semibold tracking-tight",
						children: "You are invited"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-muted-foreground",
						children: [
							"Join ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: props.invitation.organization.name }),
							" as ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: props.invitation.role }),
							"."
						]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "space-y-4 p-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border border-border bg-muted/30 p-3 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-4 text-muted-foreground" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: props.invitation.organization.name
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs text-muted-foreground",
										children: [
											"(",
											props.invitation.organization.code,
											")"
										]
									})
								]
							}),
							props.invitation.company && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-xs text-muted-foreground",
								children: [
									"Company access: ",
									props.invitation.company.name,
									" · ",
									props.invitation.company_role
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-xs text-muted-foreground",
								children: ["Invited email: ", props.invitation.email]
							})
						]
					}),
					mismatchedUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "mt-0.5 size-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"You are signed in as ",
								props.authenticatedEmail,
								". Sign out and sign in as",
								props.invitation.email,
								" to accept this invitation."
							] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							className: "w-full gap-2",
							onClick: () => router3.post("/logout"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, { className: "size-4" }), "Sign out"]
						})]
					}) : props.existingUser && props.matchesAuthenticatedUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "This invitation is for your existing account. Accept to join the organization."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							className: "w-full gap-2",
							onClick: acceptAsExisting,
							disabled: form.processing,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }),
								"Accept as ",
								props.invitation.email
							]
						})]
					}) : props.existingUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: submit,
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: "An account already exists for this email. Enter its password to accept the invitation."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Password",
								error: form.errors.password,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "password",
									value: form.data.password,
									onChange: (event) => form.setData("password", event.target.value),
									autoComplete: "current-password"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								className: "w-full gap-2",
								disabled: form.processing,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, { className: "size-4" }), "Sign in and accept"]
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: submit,
						className: "space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: "Create your account to accept this invitation."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Full name",
								error: form.errors.name,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: form.data.name,
									onChange: (event) => form.setData("name", event.target.value),
									placeholder: "Your name"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Username",
								error: form.errors.username,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: form.data.username,
									onChange: (event) => form.setData("username", event.target.value),
									placeholder: "username",
									autoComplete: "username"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Password",
								error: form.errors.password,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "password",
									value: form.data.password,
									onChange: (event) => form.setData("password", event.target.value),
									autoComplete: "new-password"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Confirm password",
								error: form.errors.password_confirmation,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									type: "password",
									value: form.data.password_confirmation,
									onChange: (event) => form.setData("password_confirmation", event.target.value),
									autoComplete: "new-password"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								className: "w-full gap-2",
								disabled: form.processing,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }), "Create account and accept"]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-center text-[11px] text-muted-foreground",
						children: [
							"This invitation expires ",
							new Date(props.invitation.expires_at).toLocaleString(),
							"."
						]
					})
				]
			}) })]
		})
	});
}
AcceptInvitationPage.layout = (page) => page;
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
export { AcceptInvitationPage as default };
