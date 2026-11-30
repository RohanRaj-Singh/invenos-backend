import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, n as Link_default, o as usePage } from "./index.esm-C1Lufhkg.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as Factory } from "./factory-C8nNxyyz.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { D as ChevronRight, S as Plus, b as Search, i as formatDate, n as formatCurrency } from "./app-CUDX3wc4.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
import { t as usePermission } from "./PermissionGuard-CHNv_CE9.js";
//#region resources/js/Pages/warehouse/Production/Index.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ProductionIndex() {
	const { props } = usePage();
	const entries = props.entries ?? [];
	const meta = props.meta ?? {};
	const filters = props.filters ?? {};
	const products = props.products ?? [];
	const canCreate = usePermission("warehouse", "production.create");
	const [search, setSearch] = (0, import_react.useState)(filters.search ?? "");
	const [status, setStatus] = (0, import_react.useState)(filters.status ?? "");
	const [productId, setProductId] = (0, import_react.useState)(filters.product_id ? String(filters.product_id) : "");
	const [dateFrom, setDateFrom] = (0, import_react.useState)(filters.date_from ?? "");
	const [dateTo, setDateTo] = (0, import_react.useState)(filters.date_to ?? "");
	const applyFilters = (event) => {
		event?.preventDefault();
		router3.get("/warehouse/production", {
			search: search || void 0,
			status: status || void 0,
			product_id: productId || void 0,
			date_from: dateFrom || void 0,
			date_to: dateTo || void 0
		}, {
			preserveState: true,
			preserveScroll: true
		});
	};
	const activeCount = (0, import_react.useMemo)(() => entries.filter((entry) => entry.status === "posted").length, [entries]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-6xl space-y-5 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				size: "sm",
				className: "-ml-2 gap-1.5",
				onClick: () => router3.visit("/warehouse"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-3.5" }), " Back to Warehouse"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Factory, { className: "size-5" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl font-semibold tracking-tight",
						children: "Production"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-sm text-muted-foreground",
						children: "Finished-stock production entries and cost history."
					})] })]
				}), canCreate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					onClick: () => router3.visit("/warehouse/production/create"),
					className: "gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), " New production entry"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: applyFilters,
				className: "flex flex-wrap items-end gap-2 rounded-xl border border-border bg-card p-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative min-w-[190px] flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: search,
							onChange: (event) => setSearch(event.target.value),
							placeholder: "Entry number or product...",
							className: "h-9 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-xs outline-none focus:border-ring"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: productId,
						onChange: (event) => setProductId(event.target.value),
						className: "h-9 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "All products"
						}), products.map((product) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: product.id,
							children: product.name
						}, product.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						value: status,
						onChange: (event) => setStatus(event.target.value),
						className: "h-9 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "All statuses"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "posted",
								children: "Posted"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "reversed",
								children: "Reversed"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						value: dateFrom,
						onChange: (event) => setDateFrom(event.target.value),
						className: "h-9 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs text-muted-foreground",
						children: "to"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						value: dateTo,
						onChange: (event) => setDateTo(event.target.value),
						className: "h-9 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						type: "submit",
						children: "Apply"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 text-xs text-muted-foreground",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [meta.total ?? entries.length, " entries"] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [activeCount, " active on this page"] })
				]
			}),
			entries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
				className: "py-14 text-center text-sm text-muted-foreground",
				children: "No production entries match the selected filters."
			}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hidden rounded-xl border border-border overflow-hidden md:block",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-border bg-muted/30 text-left text-[11px] uppercase tracking-wider text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-3",
								children: "Entry"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-3",
								children: "Product"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-3 text-right",
								children: "Quantity"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-3 text-right",
								children: "Unit cost"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-3 text-right",
								children: "Total"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-3",
								children: "Status"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "px-4 py-3",
								children: "Date"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { className: "w-8" })
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: entries.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-border/60 text-sm last:border-0 hover:bg-muted/30 cursor-pointer",
						onClick: () => router3.visit(`/warehouse/production/${entry.id}`),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-4 py-3 font-mono text-xs",
								children: entry.entry_number
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								className: "px-4 py-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "font-medium",
									children: entry.product?.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[10px] text-muted-foreground",
									children: entry.product?.sku
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								className: "px-4 py-3 text-right tabular-nums",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									entry.quantity.toLocaleString(),
									" ",
									entry.stock_unit_name
								] }), entry.entered_quantity != null && entry.conversion_factor !== 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-[10px] text-muted-foreground",
									children: [
										entry.entered_quantity.toLocaleString(),
										" ",
										entry.entered_unit_name
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-4 py-3 text-right tabular-nums",
								children: formatCurrency(entry.unit_cost)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-4 py-3 text-right font-medium tabular-nums",
								children: formatCurrency(entry.total_cost)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-4 py-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
									variant: "outline",
									className: cn("text-[10px]", entry.status === "reversed" ? "border-red-200 text-red-600" : "border-emerald-200 text-emerald-600"),
									children: entry.status
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-4 py-3 text-xs text-muted-foreground",
								children: formatDate(entry.production_date)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
								className: "px-2 py-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "size-4 text-muted-foreground/40" })
							})
						]
					}, entry.id)) })]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2 md:hidden",
				children: entries.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
					href: `/warehouse/production/${entry.id}`,
					className: "block",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						size: "sm",
						className: "hover:bg-muted/20",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
							className: "p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-mono text-[11px] text-muted-foreground",
											children: entry.entry_number
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "mt-0.5 truncate text-sm font-semibold",
											children: entry.product?.name
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
										variant: "outline",
										className: "shrink-0 text-[10px]",
										children: entry.status
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-3 grid grid-cols-3 gap-2 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] text-muted-foreground",
											children: "Qty"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "font-medium tabular-nums",
											children: [
												entry.quantity.toLocaleString(),
												" ",
												entry.stock_unit_name
											]
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] text-muted-foreground",
											children: "Unit"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-medium tabular-nums",
											children: formatCurrency(entry.unit_cost)
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] text-muted-foreground",
											children: "Total"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "font-medium tabular-nums",
											children: formatCurrency(entry.total_cost)
										})] })
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mt-2 text-[10px] text-muted-foreground",
									children: formatDate(entry.production_date)
								})
							]
						})
					})
				}, entry.id))
			})] })
		]
	});
}
//#endregion
export { ProductionIndex as default };
