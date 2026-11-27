import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { t as axios } from "./axios-BBM3yIie.js";
import { i as router3, n as Link_default, o as usePage, t as Head_default } from "./index.esm-C1Lufhkg.js";
import { t as Save } from "./save-D4S_dtxM.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { j as Calculator } from "./app-BJLOGooy.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
import CommissionTabs from "./CommissionTabs-BByT7c7R.js";
//#region resources/js/Pages/Company/Commissions/Calculator.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var toDateInput = (date) => date.toISOString().slice(0, 10);
function CommissionCalculatorPage() {
	const { props } = usePage();
	const employees = props.employees ?? [];
	const rules = props.rules ?? [];
	const commissionEnabled = props.commission_enabled !== false;
	const today = /* @__PURE__ */ new Date();
	const [userId, setUserId] = (0, import_react.useState)("");
	const [start, setStart] = (0, import_react.useState)(toDateInput(new Date(today.getFullYear(), today.getMonth(), 1)));
	const [end, setEnd] = (0, import_react.useState)(toDateInput(today));
	const [preview, setPreview] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const invalidRange = start !== "" && end !== "" && start > end;
	const eligibleCount = preview ? preview.rows.filter((row) => row.eligible).length : 0;
	const noRule = preview !== null && preview.rows.length > 0 && eligibleCount === 0;
	const runPreview = async () => {
		setError(null);
		if (!userId) {
			setError("Select an employee.");
			return;
		}
		if (!start || !end) {
			setError("Select both start and end dates.");
			return;
		}
		if (invalidRange) {
			setError("The start date must be on or before the end date.");
			return;
		}
		setLoading(true);
		try {
			const { data } = await axios.post("/company/commissions/preview", {
				user_id: userId,
				start,
				end
			});
			setPreview(data);
		} catch (e) {
			setError(e?.response?.data?.message || Object.values(e?.response?.data?.errors ?? {})[0] || "Could not preview commission.");
			setPreview(null);
		} finally {
			setLoading(false);
		}
	};
	const selectedRules = rules.filter((rule) => String(rule.user_id) === String(userId) && rule.is_active && rule.starts_on <= end && (!rule.ends_on || rule.ends_on >= start));
	(0, import_react.useEffect)(() => {
		if (!userId || !start || !end || invalidRange) return;
		runPreview();
	}, [
		userId,
		start,
		end
	]);
	const save = () => {
		if (invalidRange || !preview || preview.total_commission <= 0) return;
		router3.post("/company/commissions", {
			user_id: userId,
			start,
			end
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Head_default, { title: "Commission Calculator" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-6xl space-y-5 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-xl font-semibold tracking-tight",
				children: "Commission Calculator"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Preview eligible sales, then save a reproducible calculation."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommissionTabs, {}),
			!commissionEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300",
				children: "Commission tracking is disabled for this company. No sales are eligible."
			}),
			userId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "space-y-2 p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-semibold",
						children: "Applicable rule"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
						href: "/company/commission-rules",
						className: "text-xs font-medium text-primary underline underline-offset-2",
						children: "Manage Commission Rules"
					})]
				}), selectedRules.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-2",
					children: selectedRules.map((rule) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium",
							children: rule.rate_type === "percentage" ? `${rule.rate}%` : `${rule.rate} fixed`
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "ml-2 text-muted-foreground",
							children: [
								rule.starts_on,
								" → ",
								rule.ends_on ?? "open"
							]
						})]
					}, rule.id))
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-amber-700 dark:text-amber-300",
					children: "No commission rule applies to this employee for the selected period."
				})]
			}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
				className: "flex flex-col gap-2 p-4 sm:flex-row sm:items-end",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "mb-1 block text-xs font-medium",
							children: "Employee"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: userId,
							onChange: (e) => {
								setUserId(e.target.value);
								setPreview(null);
							},
							className: "h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Select…"
							}), employees.map((e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: e.id,
								children: e.name
							}, e.id))]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "mb-1 block text-xs font-medium",
						children: "From"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						value: start,
						max: end || void 0,
						onClick: (event) => {
							try {
								event.currentTarget.showPicker?.();
							} catch {}
						},
						onChange: (e) => {
							setStart(e.target.value);
							setPreview(null);
						},
						className: `h-9 rounded-lg border bg-background px-2.5 text-sm ${invalidRange ? "border-red-400" : "border-input"}`
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "mb-1 block text-xs font-medium",
						children: "To"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						value: end,
						min: start || void 0,
						onClick: (event) => {
							try {
								event.currentTarget.showPicker?.();
							} catch {}
						},
						onChange: (e) => {
							setEnd(e.target.value);
							setPreview(null);
						},
						className: `h-9 rounded-lg border bg-background px-2.5 text-sm ${invalidRange ? "border-red-400" : "border-input"}`
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						onClick: runPreview,
						disabled: !userId || !start || !end || loading || invalidRange,
						className: "gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calculator, { className: "size-4" }),
							" ",
							loading ? "Calculating…" : "Refresh preview"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						onClick: save,
						disabled: !preview || invalidRange || preview.total_commission <= 0,
						className: "gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "size-4" }), " Finalize calculation"]
					})
				]
			}) }),
			invalidRange && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-red-500",
				children: "The start date must be on or before the end date."
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-red-500",
				children: error
			}),
			employees.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "This company has no active employees. Add an employee before calculating commission."
			}),
			noRule && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700 dark:border-amber-800 dark:bg-amber-950/20 dark:text-amber-300",
				children: "No commission rule applies to these sales. Configure a rule for this employee and period before saving a calculation."
			}),
			preview && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-3 sm:grid-cols-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Eligible base",
						value: preview.total_base
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Commission",
						value: preview.total_commission
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Excluded sales",
						value: preview.excluded
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
						label: "Eligible rows",
						value: eligibleCount
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
				className: "overflow-x-auto p-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "border-b border-border text-left text-xs text-muted-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-2 font-medium",
								children: "Invoice"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-2 font-medium",
								children: "Date"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-2 font-medium",
								children: "Gross"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-2 font-medium",
								children: "Returns"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-2 font-medium",
								children: "Base"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-2 font-medium",
								children: "Rate"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-2 font-medium",
								children: "Commission"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-2 font-medium",
								children: "Status"
							})
						] })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", {
						className: "divide-y divide-border",
						children: [preview.rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: !row.eligible ? "opacity-60" : "",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 font-mono text-xs",
									children: row.invoice_number
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: row.date
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 tabular-nums",
									children: row.gross
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 tabular-nums",
									children: row.returns
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 tabular-nums",
									children: row.base
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: row.rate_type === "percentage" ? `${row.rate}%` : row.rate ?? "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 tabular-nums font-medium",
									children: row.commission
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									children: row.eligible ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
										variant: "outline",
										children: "Eligible"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs text-muted-foreground",
										children: row.reason
									})
								})
							]
						}, row.sale_id)), preview.rows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							colSpan: 8,
							className: "px-4 py-8 text-center text-muted-foreground",
							children: "No sales for this employee in the selected period."
						}) })]
					})]
				})
			}) })] })
		]
	})] });
}
function Stat({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
		className: "p-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-xs text-muted-foreground",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-lg font-semibold tabular-nums",
			children: value
		})]
	}) });
}
//#endregion
export { CommissionCalculatorPage as default };
