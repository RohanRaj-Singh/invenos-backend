import { a as useForm, n as Link_default, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as UserPlus } from "./user-plus-ChzjDGQa.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Input } from "./input-DQnCTMKP.js";
//#region resources/js/Pages/Organization/CreateMember.tsx
var import_jsx_runtime = require_jsx_runtime();
function CreateMemberPage(props) {
	const form = useForm({
		name: "",
		email: "",
		username: "",
		role: "member",
		companies: []
	});
	const selectedRole = (companyId) => form.data.companies.find((company) => company.id === companyId)?.role;
	const setCompany = (companyId, role) => {
		form.setData("companies", role === null ? form.data.companies.filter((company) => company.id !== companyId) : form.data.companies.some((company) => company.id === companyId) ? form.data.companies.map((company) => company.id === companyId ? {
			...company,
			role
		} : company) : [...form.data.companies, {
			id: companyId,
			role
		}]);
	};
	const submit = (event) => {
		event.preventDefault();
		form.post("/organization/members", { preserveScroll: false });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Add person" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-3xl space-y-5 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
				href: "/organization/members",
				className: "inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), " Back to people"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "size-5 text-primary" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight",
					children: "Add person"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-0.5 text-sm text-muted-foreground",
					children: [
						"Create an account for ",
						props.organization.name,
						". A password is generated and shown once."
					]
				})] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
				className: "p-5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: submit,
					className: "space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Full name",
									error: form.errors.name,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										autoFocus: true,
										value: form.data.name,
										onChange: (event) => form.setData("name", event.target.value),
										placeholder: "e.g. Ali Khan"
									})
								}),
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
									label: "Username (optional)",
									error: form.errors.username,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.username,
										onChange: (event) => form.setData("username", event.target.value),
										placeholder: "Generated from the email if empty"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Organization access",
									error: form.errors.role,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: form.data.role,
										onChange: (event) => form.setData("role", event.target.value),
										className: "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
										children: props.roles.map((role) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: role.value,
											children: role.label
										}, role.value))
									})
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-semibold",
									children: "Business access"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "Choose every business this person can open and the role they hold in each one."
								})] }),
								props.companies.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground",
									children: "No active businesses yet. Create a company first, then assign access."
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "divide-y divide-border rounded-lg border border-border",
									children: props.companies.map((company) => {
										const role = selectedRole(company.id);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "flex min-w-0 items-center gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: role !== void 0,
													onChange: () => setCompany(company.id, role === void 0 ? "salesman" : null),
													className: "size-4 rounded border-input accent-primary"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "block truncate text-sm font-medium",
														children: company.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "block truncate text-xs text-muted-foreground",
														children: company.code
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
												value: role ?? "salesman",
												onChange: (event) => setCompany(company.id, event.target.value),
												disabled: role === void 0,
												"aria-label": `Role for ${company.name}`,
												className: "h-8 w-32 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring disabled:opacity-40",
												children: props.companyRoles.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: option.value,
													children: option.label
												}, option.value))
											})]
										}, company.id);
									})
								}),
								form.errors.companies && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-red-500",
									children: form.errors.companies
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground",
							children: "The account is active immediately. The one-time password is not emailed and is not written to the audit log."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								onClick: () => history.back(),
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								disabled: form.processing,
								className: "gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "size-4" }), form.processing ? "Creating…" : "Create account"]
							})]
						})
					]
				})
			}) })
		]
	})] });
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
export { CreateMemberPage as default };
