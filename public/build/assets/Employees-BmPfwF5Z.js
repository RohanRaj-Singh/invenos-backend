import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { a as useForm, i as router3, n as Link_default, o as usePage, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as KeyRound } from "./key-round-D89RnGQX.js";
import { t as Trash2 } from "./trash-2-D6E37i_K.js";
import { t as UserPlus } from "./user-plus-ChzjDGQa.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { n as DialogContent, t as Dialog } from "./dialog-B8MYY4ET.js";
import { v as Settings2 } from "./app-DknjJDlO.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
//#region resources/js/Pages/Company/Employees.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function EmployeesPage() {
	const { props } = usePage();
	const employees = props.employees ?? [];
	const roles = props.roles ?? [];
	props.statuses;
	const company = props.company;
	const credentials = props.flash?.initial_credentials;
	const form = useForm({
		name: "",
		email: "",
		username: "",
		role: "salesman"
	});
	const [error, setError] = (0, import_react.useState)(null);
	const [passwordEmployee, setPasswordEmployee] = (0, import_react.useState)(null);
	const [password, setPassword] = (0, import_react.useState)("");
	const [passwordError, setPasswordError] = (0, import_react.useState)(null);
	const [savingPassword, setSavingPassword] = (0, import_react.useState)(false);
	const [search, setSearch] = (0, import_react.useState)("");
	const [roleFilter, setRoleFilter] = (0, import_react.useState)("all");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("all");
	const openPassword = (employee) => {
		setPasswordEmployee(employee);
		setPassword("");
		setPasswordError(null);
	};
	const savePassword = (event) => {
		event.preventDefault();
		if (!passwordEmployee) return;
		setPasswordError(null);
		setSavingPassword(true);
		router3.post(`/company/employees/${passwordEmployee.id}/password`, { password }, {
			preserveScroll: true,
			onSuccess: () => {
				setPasswordEmployee(null);
				setPassword("");
			},
			onError: (errors) => setPasswordError(Object.values(errors)[0] ?? "Could not update the password."),
			onFinish: () => setSavingPassword(false)
		});
	};
	const visible = employees.filter((employee) => {
		const matchesSearch = search.trim() === "" || `${employee.name} ${employee.email} ${employee.username}`.toLowerCase().includes(search.toLowerCase());
		const isAdminRole = employee.role === "admin" || employee.role === "manager";
		const matchesRole = roleFilter === "all" || (roleFilter === "admin" ? isAdminRole : !isAdminRole);
		const matchesStatus = statusFilter === "all" || employee.status === statusFilter;
		return matchesSearch && matchesRole && matchesStatus;
	});
	const createEmployee = (event) => {
		event.preventDefault();
		form.post("/company/employees", {
			preserveScroll: true,
			onSuccess: () => form.reset(),
			onError: (errors) => setError(Object.values(errors)[0] ?? "Could not create the account.")
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Users & Employees" }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto max-w-5xl space-y-5 p-4 sm:p-6 lg:p-8",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1 text-[11px] text-muted-foreground",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
							href: "/company/settings",
							className: "hover:text-foreground",
							children: "Settings"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "/" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-foreground",
							children: "Employees & Access"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex size-10 items-center justify-center rounded-xl bg-primary/10",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "size-5 text-primary" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl font-semibold tracking-tight",
						children: "Users & Employees"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-muted-foreground",
						children: [
							"People with access to ",
							company?.name,
							"."
						]
					})] })]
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
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "space-y-3 p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold",
							children: "Add an employee"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: "Creates an active account for this company. A password is generated once."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: createEmployee,
							className: "grid grid-cols-1 gap-2 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									required: true,
									value: form.data.name,
									onChange: (e) => form.setData("name", e.target.value),
									placeholder: "Full name",
									className: "h-9 rounded-lg border border-input bg-background px-3 text-sm"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "email",
									required: true,
									value: form.data.email,
									onChange: (e) => form.setData("email", e.target.value),
									placeholder: "employee@example.com",
									className: "h-9 rounded-lg border border-input bg-background px-3 text-sm"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									value: form.data.username,
									onChange: (e) => form.setData("username", e.target.value),
									placeholder: "Username (optional)",
									className: "h-9 rounded-lg border border-input bg-background px-3 text-sm"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: form.data.role,
									onChange: (e) => form.setData("role", e.target.value),
									className: "h-9 rounded-lg border border-input bg-background px-2.5 text-sm",
									children: roles.map((role) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: role.value,
										children: role.label
									}, role.value))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "sm:col-span-2 flex justify-end",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										type: "submit",
										disabled: form.processing,
										className: "gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "size-4" }), " Create account"]
									})
								})
							]
						}),
						error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-red-500",
							children: error
						}),
						form.errors.name && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-red-500",
							children: form.errors.name
						}),
						form.errors.email && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-red-500",
							children: form.errors.email
						}),
						form.errors.username && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-red-500",
							children: form.errors.username
						})
					]
				}) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-2 sm:flex-row",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: search,
							onChange: (e) => setSearch(e.target.value),
							placeholder: "Search employees…",
							className: "h-9 flex-1 rounded-lg border border-input bg-background px-3 text-sm"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: roleFilter,
							onChange: (e) => setRoleFilter(e.target.value),
							className: "h-9 rounded-lg border border-input bg-background px-2.5 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "all",
									children: "All roles"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "admin",
									children: "Admin"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "salesman",
									children: "Salesman"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: statusFilter,
							onChange: (e) => setStatusFilter(e.target.value),
							className: "h-9 rounded-lg border border-input bg-background px-2.5 text-sm",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "all",
									children: "All statuses"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "active",
									children: "Active"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "suspended",
									children: "Suspended"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "revoked",
									children: "Revoked"
								})
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
					className: "overflow-x-auto p-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
							className: "border-b border-border text-left text-xs text-muted-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 font-medium",
									children: "Employee"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 font-medium",
									children: "Role"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 font-medium",
									children: "Status"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 font-medium",
									children: "Discount"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 font-medium",
									children: "Commission"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									className: "px-4 py-2 font-medium text-right",
									children: "Actions"
								})
							] })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", {
							className: "divide-y divide-border",
							children: [visible.map((employee) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "px-4 py-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "font-medium",
										children: [employee.name, employee.is_self && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "ml-1 text-xs text-muted-foreground",
											children: "(you)"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-xs text-muted-foreground",
										children: [
											employee.email,
											" · @",
											employee.username
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										defaultValue: employee.role === "manager" || employee.role === "admin" ? "admin" : "salesman",
										disabled: employee.is_self,
										onChange: (e) => router3.put(`/company/employees/${employee.id}`, { role: e.target.value }, { preserveScroll: true }),
										className: "h-8 rounded-lg border border-input bg-background px-2 text-xs disabled:opacity-50",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "admin",
											children: "Admin"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "salesman",
											children: "Salesman"
										})]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
										variant: "outline",
										children: employee.status
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 text-xs text-muted-foreground",
									children: employee.max_discount_pct === null ? "—" : `${employee.max_discount_pct}%`
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 text-xs text-muted-foreground",
									children: employee.commission_rules > 0 ? `${employee.commission_rules} rule(s)` : "None"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-end gap-1",
										children: [
											!employee.is_self && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												variant: "outline",
												size: "sm",
												className: "gap-1",
												onClick: () => router3.visit(`/company/employees/${employee.id}/capabilities`),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Settings2, { className: "size-3.5" }), " Capabilities"]
											}),
											!employee.is_self && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
												variant: "outline",
												size: "sm",
												className: "gap-1",
												onClick: () => openPassword(employee),
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "size-3.5" }), " Set password"]
											}),
											!employee.is_self && (employee.status !== "suspended" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												variant: "outline",
												size: "sm",
												onClick: () => router3.put(`/company/employees/${employee.id}`, { status: "suspended" }, { preserveScroll: true }),
												children: "Suspend"
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												variant: "outline",
												size: "sm",
												onClick: () => router3.put(`/company/employees/${employee.id}`, { status: "active" }, { preserveScroll: true }),
												children: "Activate"
											})),
											!employee.is_self && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
												variant: "outline",
												size: "sm",
												className: "text-red-600",
												onClick: () => router3.delete(`/company/employees/${employee.id}`, { preserveScroll: true }),
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5" })
											})
										]
									})
								})
							] }, employee.id)), visible.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								colSpan: 6,
								className: "px-4 py-8 text-center text-muted-foreground",
								children: employees.length === 0 ? "No employees yet." : "No employees match these filters."
							}) })]
						})]
					})
				}) })
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: passwordEmployee !== null,
			onOpenChange: (open) => {
				if (!open) setPasswordEmployee(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
				className: "sm:max-w-sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: savePassword,
					className: "space-y-4 p-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold",
							children: "Set password"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-0.5 text-xs text-muted-foreground",
							children: [
								"New password for ",
								passwordEmployee?.name,
								". Minimum 8 characters."
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "mb-1.5 block text-xs font-medium",
								children: "New password"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "password",
								autoFocus: true,
								required: true,
								minLength: 8,
								value: password,
								onChange: (event) => setPassword(event.target.value),
								className: "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring"
							}),
							passwordError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-red-500",
								children: passwordError
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "outline",
								onClick: () => setPasswordEmployee(null),
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "submit",
								disabled: savingPassword || password.length < 8,
								children: savingPassword ? "Saving…" : "Save password"
							})]
						})
					]
				})
			})
		})
	] });
}
//#endregion
export { EmployeesPage as default };
