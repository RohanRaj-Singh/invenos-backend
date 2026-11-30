import { a as useForm } from "./index.esm-C1Lufhkg.js";
import { t as Save } from "./save-D4S_dtxM.js";
import { t as ShieldAlert } from "./shield-alert-DWM_zc33.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { j as Building2 } from "./app-CUDX3wc4.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Input } from "./input-DQnCTMKP.js";
//#region resources/js/Pages/Organization/Overview.tsx
var import_jsx_runtime = require_jsx_runtime();
function OrganizationOverviewPage({ organization, settings, statuses }) {
	const form = useForm({
		name: organization.name,
		legal_name: organization.legal_name ?? "",
		email: organization.email ?? "",
		phone: organization.phone ?? "",
		address: organization.address ?? "",
		website: organization.website ?? "",
		status: organization.status,
		settings: {
			currency: settings.currency,
			timezone: settings.timezone,
			date_format: settings.date_format
		}
	});
	const submit = (event) => {
		event.preventDefault();
		form.put("/organization", { preserveScroll: true });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex flex-wrap items-start justify-between gap-3",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/10",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-5 text-blue-600" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight",
					children: "Business"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-0.5 text-sm text-muted-foreground",
					children: [
						"Manage the details for ",
						organization.name,
						"."
					]
				})] })]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: submit,
			className: "space-y-6",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Business details",
					description: "Your business's name and contact information.",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
						className: "grid grid-cols-1 gap-4 p-5 sm:grid-cols-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Business name",
								error: form.errors.name,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: form.data.name,
									onChange: (event) => form.setData("name", event.target.value),
									"aria-invalid": !!form.errors.name
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Short code",
								hint: "This short code is permanent and unique.",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: organization.code,
									disabled: true,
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
								label: "Availability",
								error: form.errors.status,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: form.data.status,
									onChange: (event) => form.setData("status", event.target.value),
									className: "h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
									children: statuses.map((status) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: status,
										children: status.charAt(0).toUpperCase() + status.slice(1)
									}, status))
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
					}) })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
					title: "Defaults",
					description: "Default preferences for this business.",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
						className: "grid grid-cols-1 gap-4 p-5 sm:grid-cols-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Currency",
								error: form.errors["settings.currency"],
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: form.data.settings.currency,
									onChange: (event) => form.setData("settings", {
										...form.data.settings,
										currency: event.target.value
									}),
									placeholder: "PKR"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Timezone",
								error: form.errors["settings.timezone"],
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: form.data.settings.timezone,
									onChange: (event) => form.setData("settings", {
										...form.data.settings,
										timezone: event.target.value
									}),
									placeholder: "Asia/Karachi"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Date format",
								error: form.errors["settings.date_format"],
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: form.data.settings.date_format,
									onChange: (event) => form.setData("settings", {
										...form.data.settings,
										date_format: event.target.value
									}),
									placeholder: "YYYY-MM-DD"
								})
							})
						]
					}) })
				}),
				form.data.status !== "active" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "mt-0.5 size-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Changing availability can remove access for people in this business and its companies. You cannot do this when it is your only managed business." })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-end",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						type: "submit",
						disabled: form.processing,
						className: "gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "size-4" }), "Save changes"]
					})
				})
			]
		})]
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
export { OrganizationOverviewPage as default };
