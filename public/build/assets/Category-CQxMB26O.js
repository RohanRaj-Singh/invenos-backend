import { a as useForm, i as router3, t as Head_default } from "./index.esm-DzyjH29e.js";
import { t as Save } from "./save-D4S_dtxM.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { f as useAuth } from "./app-FcS__GHb.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Input } from "./input-BDOYr5mA.js";
import SettingsShell from "./SettingsShell-C6mJlX7A.js";
//#region resources/js/Pages/Company/Settings/Category.tsx
var import_jsx_runtime = require_jsx_runtime();
var META = {
	general: {
		title: "General",
		description: "Core business identity and regional preferences."
	},
	sales: {
		title: "Sales & POS",
		description: "Counter defaults, receipts and how sale numbers are issued."
	},
	purchases: {
		title: "Purchases",
		description: "How purchase bills are numbered and recorded."
	},
	inventory: {
		title: "Inventory",
		description: "Stock behaviour and inventory defaults for this company."
	}
};
function CompanySettingsCategoryPage({ category, company, companySettings }) {
	const { can } = useAuth();
	const meta = META[category];
	const canManage = can("settings", "manage");
	const form = useForm({
		business: { ...companySettings.business },
		receipt: { ...companySettings.receipt },
		pos: { ...companySettings.pos },
		inventory: { ...companySettings.inventory },
		sales: { ...companySettings.sales },
		purchases: { ...companySettings.purchases },
		production: { ...companySettings.production },
		accounting: { ...companySettings.accounting }
	});
	const setBusiness = (key, value) => form.setData("business", {
		...form.data.business,
		[key]: value
	});
	const setPos = (key, value) => form.setData("pos", {
		...form.data.pos,
		[key]: value
	});
	const setInventory = (key, value) => form.setData("inventory", {
		...form.data.inventory,
		[key]: value
	});
	const setSales = (key, value) => form.setData("sales", {
		...form.data.sales,
		[key]: value
	});
	const setPurchases = (key, value) => form.setData("purchases", {
		...form.data.purchases,
		[key]: value
	});
	const setProduction = (key, value) => form.setData("production", {
		...form.data.production,
		[key]: value
	});
	const setAccounting = (key, value) => form.setData("accounting", {
		...form.data.accounting,
		[key]: value
	});
	const error = (group, key) => form.errors[`${group}.${key}`];
	const submit = (event) => {
		event.preventDefault();
		form.put("/company/settings", { preserveScroll: true });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SettingsShell, {
		category,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: `${meta.title} · Settings` }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight",
					children: meta.title
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-sm text-muted-foreground",
					children: meta.description
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 text-[11px] text-muted-foreground",
					children: [
						"Applies only to ",
						company.name,
						"."
					]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: submit,
				className: "space-y-6",
				children: [
					category === "general" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
						title: "Business details",
						description: "How this company appears on invoices and receipts.",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
							className: "grid grid-cols-1 gap-4 p-5 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Business name",
									error: error("business", "business_name"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.business.business_name ?? "",
										onChange: (event) => setBusiness("business_name", event.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Phone",
									error: error("business", "phone"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.business.phone ?? "",
										onChange: (event) => setBusiness("phone", event.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Email",
									error: error("business", "email"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										type: "email",
										value: form.data.business.email ?? "",
										onChange: (event) => setBusiness("email", event.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Website",
									error: error("business", "website"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.business.website ?? "",
										onChange: (event) => setBusiness("website", event.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "sm:col-span-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Address",
										error: error("business", "address"),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											value: form.data.business.address ?? "",
											onChange: (event) => setBusiness("address", event.target.value),
											rows: 2,
											className: "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "sm:col-span-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Short description",
										error: error("business", "description"),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											value: form.data.business.description ?? "",
											onChange: (event) => setBusiness("description", event.target.value),
											rows: 2,
											className: "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-ring"
										})
									})
								})
							]
						}) })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
						title: "Regional preferences",
						description: "Used across this company.",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
							className: "grid grid-cols-1 gap-4 p-5 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Currency",
									error: error("business", "currency"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.business.currency ?? "",
										onChange: (event) => setBusiness("currency", event.target.value.toUpperCase()),
										placeholder: "PKR"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Currency symbol",
									error: error("business", "currency_symbol"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.business.currency_symbol ?? "",
										onChange: (event) => setBusiness("currency_symbol", event.target.value),
										placeholder: "Rs."
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Time zone",
									error: error("business", "timezone"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.business.timezone ?? "",
										onChange: (event) => setBusiness("timezone", event.target.value),
										placeholder: "Asia/Karachi"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Date format",
									error: error("business", "date_format"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.business.date_format ?? "",
										onChange: (event) => setBusiness("date_format", event.target.value),
										placeholder: "YYYY-MM-DD"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Time format",
									error: error("business", "time_format"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: form.data.business.time_format ?? "12h",
										onChange: (event) => setBusiness("time_format", event.target.value),
										className: "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "12h",
											children: "12-hour (AM/PM)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "24h",
											children: "24-hour"
										})]
									})
								})
							]
						}) })
					})] }),
					category === "sales" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
							title: "Point of sale",
							description: "Defaults for new sales at the counter.",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
								className: "grid grid-cols-1 gap-4 p-5 sm:grid-cols-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Default payment method",
									error: error("pos", "default_payment_method"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: form.data.pos.default_payment_method ?? "cash",
										onChange: (event) => setPos("default_payment_method", event.target.value),
										className: "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "cash",
												children: "Cash"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "card",
												children: "Card"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "transfer",
												children: "Bank transfer"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "easypaisa",
												children: "Easypaisa"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "jazzcash",
												children: "JazzCash"
											})
										]
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-end pb-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
										label: "Allow holding sales",
										checked: form.data.pos.enable_hold_sales !== false,
										onChange: (value) => setPos("enable_hold_sales", value)
									})
								})]
							}) })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
							title: "Receipts & documents",
							description: "Paper, layouts and what appears on printed bills are managed in Printing & Documents.",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
								className: "p-5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => router3.visit("/company/settings/printing"),
									className: "text-sm font-medium text-primary hover:underline",
									children: "Open Printing & Documents →"
								})
							}) })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
							title: "Sales numbering",
							description: "Prefix used on new sale numbers.",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
								className: "p-5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Sale number prefix",
									error: error("sales", "invoice_prefix"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										value: form.data.sales.invoice_prefix ?? "",
										onChange: (event) => setSales("invoice_prefix", event.target.value),
										placeholder: "INV-"
									})
								})
							}) })
						})
					] }),
					category === "purchases" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
						title: "Purchase numbering",
						description: "Prefix used on new purchase numbers.",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
							className: "p-5",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Purchase number prefix",
								error: error("purchases", "purchase_prefix"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									value: form.data.purchases.purchase_prefix ?? "",
									onChange: (event) => setPurchases("purchase_prefix", event.target.value),
									placeholder: "PUR-"
								})
							})
						}) })
					}),
					category === "inventory" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
							title: "Stock preferences",
							description: "How stock is handled for this company.",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
								className: "p-5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
									label: "Allow stock to go below zero",
									checked: form.data.inventory.allow_negative_stock === true,
									onChange: (value) => setInventory("allow_negative_stock", value)
								})
							}) })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
							title: "Returns & accounting",
							description: "How returned goods affect cost of goods sold.",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
								className: "space-y-2 p-5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Non-restocking return COGS",
										error: error("accounting", "non_restocking_return_cogs"),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: form.data.accounting.non_restocking_return_cogs ?? "retain",
											onChange: (event) => setAccounting("non_restocking_return_cogs", event.target.value),
											className: "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "retain",
												children: "Retain original COGS"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "reverse",
												children: "Reverse original COGS"
											})]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground",
										children: "Saleable returns always reverse their original sale cost. Non-restocking or damaged returns can retain that cost or reverse it. The policy is snapshotted on each completed return, so changing it does not rewrite history."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Positive stock adjustment valuation",
										error: error("accounting", "positive_adjustment_valuation"),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: form.data.accounting.positive_adjustment_valuation ?? "average",
											onChange: (event) => setAccounting("positive_adjustment_valuation", event.target.value),
											className: "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "average",
													children: "Inherit current average cost"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "enter_cost",
													children: "Require operator-entered cost"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "uncosted",
													children: "Keep quantity uncosted"
												})
											]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground",
										children: "For positive adjustments, inherit the existing average, require an acquisition cost, or leave the added quantity pending valuation. Negative adjustments are unchanged."
									})
								]
							}) })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Section, {
							title: "Production & costing",
							description: "How completed production entries affect product pricing.",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
								className: "space-y-2 p-5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
									label: "Automatically update purchase price from production cost",
									checked: form.data.production.update_purchase_price_from_cost === true,
									onChange: (value) => setProduction("update_purchase_price_from_cost", value)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: "When a production entry is successfully posted, set the product purchase price to the calculated cost per stock unit. Disabling this preserves the existing purchase price."
								})]
							}) })
						})
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "outline",
							onClick: () => router3.visit("/company/settings"),
							children: "Cancel"
						}), canManage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							type: "submit",
							disabled: form.processing,
							className: "gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "size-4" }), "Save changes"]
						})]
					})
				]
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
function Check({ label, checked, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "flex items-center gap-2 text-xs text-muted-foreground",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type: "checkbox",
			checked,
			onChange: (event) => onChange(event.target.checked),
			className: "size-4 rounded border-input accent-primary"
		}), label]
	});
}
//#endregion
export { CompanySettingsCategoryPage as default };
