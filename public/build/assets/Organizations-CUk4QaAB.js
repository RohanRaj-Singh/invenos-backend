import { t as require_jsx_runtime } from "./jsx-runtime-Do9val7F.js";
import { t as ShieldCheck } from "./shield-check-DmSKa24n.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-CTa7sOGP.js";
import { Tt as Building2, gt as Plus, jt as useForm } from "./app-CfMwUEGC.js";
import { n as CardContent, t as Card } from "./card-1EYOepvR.js";
import { t as Input } from "./input-BrDmJZjV.js";
import { t as Badge } from "./badge-CFYtyx5n.js";
//#region resources/js/Pages/Platform/Organizations.tsx
var import_jsx_runtime = require_jsx_runtime();
function PlatformOrganizationsPage({ organizations }) {
	const form = useForm({
		name: "",
		code: "",
		legal_name: "",
		email: "",
		phone: "",
		address: "",
		website: ""
	});
	const submit = (event) => {
		event.preventDefault();
		form.post("/platform/organizations", {
			preserveScroll: true,
			onSuccess: () => form.reset()
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600/20 to-violet-600/5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-5 text-violet-600" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-muted-foreground mb-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-semibold uppercase tracking-wider",
							children: "System"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl font-semibold tracking-tight",
						children: "Businesses"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-sm text-muted-foreground",
						children: "Provision businesses on this installation. The creator becomes the first business administrator."
					})
				] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Create business",
				description: "Business codes are permanent and globally unique.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
					className: "p-5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: submit,
						className: "space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 gap-4 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Business name",
									error: form.errors.name,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.name,
										onChange: (event) => form.setData("name", event.target.value),
										placeholder: "e.g. Northstar Group"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Short code",
									error: form.errors.code,
									hint: "Use a short uppercase identifier.",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.code,
										onChange: (event) => form.setData("code", event.target.value.toUpperCase()),
										placeholder: "e.g. NORTH",
										className: "font-mono"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Legal name",
									error: form.errors.legal_name,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.legal_name,
										onChange: (event) => form.setData("legal_name", event.target.value),
										placeholder: "Registered legal name"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Email",
									error: form.errors.email,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "email",
										value: form.data.email,
										onChange: (event) => form.setData("email", event.target.value),
										placeholder: "group@example.com"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Phone",
									error: form.errors.phone,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.phone,
										onChange: (event) => form.setData("phone", event.target.value),
										placeholder: "+92 3XX XXXXXXX"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Website",
									error: form.errors.website,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.website,
										onChange: (event) => form.setData("website", event.target.value),
										placeholder: "https://example.com"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "sm:col-span-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Address",
										error: form.errors.address,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											value: form.data.address,
											onChange: (event) => form.setData("address", event.target.value),
											rows: 3,
											className: "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring",
											placeholder: "Business address"
										})
									})
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								type: "submit",
								disabled: form.processing,
								className: "gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), "Create business"]
							})
						})]
					})
				}) })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
				title: "Businesses",
				description: "All businesses on this installation.",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [organizations.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
						className: "py-10 text-center text-sm text-muted-foreground",
						children: "No businesses yet."
					}) }), organizations.map((organization) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
						className: "flex flex-wrap items-start justify-between gap-3 p-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "truncate text-sm font-semibold",
											children: organization.name
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
											variant: "outline",
											className: "font-mono text-[10px]",
											children: organization.code
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
											variant: "outline",
											className: cn("text-[10px]", organization.status === "active" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : organization.status === "suspended" ? "border-red-200 bg-red-50 text-red-700" : "border-amber-200 bg-amber-50 text-amber-700"),
											children: organization.status
										})
									]
								}),
								organization.legal_name && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-xs text-muted-foreground",
									children: organization.legal_name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "mt-1 text-xs text-muted-foreground",
									children: [
										organization.companies_count,
										" businesses · ",
										organization.members_count,
										" people"
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs text-muted-foreground",
							children: organization.created_at ? new Date(organization.created_at).toLocaleDateString() : ""
						})]
					}) }, organization.id))]
				})
			})
		]
	});
}
function Section({ title, description, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
			className: "text-base font-semibold",
			children: title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-0.5 text-xs text-muted-foreground",
			children: description
		})] }), children]
	});
}
function Field({ label, hint, error, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			className: "mb-1.5 block text-xs font-medium",
			children: label
		}),
		children,
		hint && !error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 text-[11px] text-muted-foreground",
			children: hint
		}),
		error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-1 text-xs text-red-500",
			children: error
		})
	] });
}
//#endregion
export { PlatformOrganizationsPage as default };
