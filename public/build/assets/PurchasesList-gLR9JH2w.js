import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, o as usePage } from "./index.esm-C1Lufhkg.js";
import { t as ArrowRight } from "./arrow-right-BaJB_osx.js";
import { t as LoaderCircle } from "./loader-circle-CdtlPMRw.js";
import { t as Printer } from "./printer-SCaoHvv-.js";
import { t as RotateCcw } from "./rotate-ccw-DB3zy8KA.js";
import { t as Share2 } from "./share-2-BDkinF3u.js";
import { t as Store } from "./store-BIRNZhQW.js";
import { t as Trash2 } from "./trash-2-D6E37i_K.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { a as BulkActionBar, i as ConfirmActionDialog, n as openPdfBlob, o as Checkbox, r as useRowSelection, t as fetchPdfPost } from "./open-pdf-6kr-DetJ.js";
import { D as ChevronRight, P as toast, S as Plus, b as Search, g as ShoppingBag, i as formatDate, n as formatCurrency } from "./app-CUDX3wc4.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { t as usePermission } from "./PermissionGuard-CHNv_CE9.js";
import { n as shareInvoiceFile } from "./share-invoice-BfyHekr6.js";
import { t as DateFilter } from "./DateFilter-DxZCqVm9.js";
//#region resources/js/Pages/purchases/PurchasesList.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var payBadge = {
	paid: "text-emerald-600 dark:text-emerald-400",
	partial: "text-amber-600 dark:text-amber-400",
	unpaid: "text-red-600 dark:text-red-400"
};
var statusBadge = {
	received: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
	pending: "bg-slate-50 text-slate-700 dark:bg-slate-500/10 dark:text-slate-400"
};
var statusText = {
	received: "text-blue-700 dark:text-blue-400",
	pending: "text-slate-700 dark:text-slate-400"
};
function PurchasesListPage() {
	const { props } = usePage();
	const { purchases, meta } = props;
	const [search, setSearch] = (0, import_react.useState)("");
	const [filterStatus, setFilterStatus] = (0, import_react.useState)("all");
	const [dateFilter, setDateFilter] = (0, import_react.useState)({
		dateFrom: "",
		dateTo: "",
		quick: ""
	});
	const canCreate = usePermission("purchases", "create");
	const handleDateChange = (val) => {
		setDateFilter(val);
		router3.get("/purchases", {
			date_from: val.dateFrom,
			date_to: val.dateTo,
			quick: val.quick,
			search,
			status: filterStatus
		}, {
			preserveState: true,
			replace: true
		});
	};
	const list = purchases || [];
	const filtered = (0, import_react.useMemo)(() => {
		return list.filter((bill) => {
			if (search) {
				const q = search.toLowerCase();
				const nameMatch = (bill.supplier_name || "").toLowerCase().includes(q);
				const refMatch = (bill.invoice_ref || "").toLowerCase().includes(q);
				if (!nameMatch && !refMatch) return false;
			}
			if (filterStatus !== "all" && bill.status !== filterStatus) return false;
			return true;
		});
	}, [
		list,
		search,
		filterStatus
	]);
	const totalAmount = (0, import_react.useMemo)(() => filtered.reduce((s, x) => s + (x.total_amount || 0), 0), [filtered]);
	const selection = useRowSelection(filtered);
	const canDelete = usePermission("purchases", "delete");
	const canBulkDelete = props.auth?.user?.is_platform_admin === true && canDelete;
	const [busy, setBusy] = (0, import_react.useState)(null);
	const [confirmOpen, setConfirmOpen] = (0, import_react.useState)(false);
	const selectedBills = (0, import_react.useMemo)(() => filtered.filter((b) => selection.selected.includes(b.id)), [filtered, selection.selected]);
	const handleBulkPrint = async () => {
		if (busy) return;
		setBusy("print");
		try {
			openPdfBlob(await fetchPdfPost("/purchases/bulk/pdf", selection.selected));
		} catch {
			toast.error("Could not prepare the PDF.");
		} finally {
			setBusy(null);
		}
	};
	const handleBulkShare = async () => {
		if (busy) return;
		setBusy("share");
		try {
			const blob = await fetchPdfPost("/purchases/bulk/pdf", selection.selected);
			const file = new File([blob], `purchase-bills-${selection.selected.length}.pdf`, { type: "application/pdf" });
			const total = selectedBills.reduce((sum, b) => sum + (b.total_amount || 0), 0);
			await shareInvoiceFile({
				file,
				message: `*Purchase Bills*\n\n${selection.selected.length} document${selection.selected.length > 1 ? "s" : ""}\nTotal: ${formatCurrency(total)}`,
				onFallback: () => openPdfBlob(file)
			});
		} catch {
			toast.error("Could not prepare the PDF.");
		} finally {
			setBusy(null);
		}
	};
	const handleBulkDelete = () => {
		router3.post("/purchases/bulk/delete", { ids: selection.selected }, {
			preserveScroll: true,
			onSuccess: () => {
				setConfirmOpen(false);
				selection.clear();
			},
			onError: () => toast.error("Could not delete the selected purchases.")
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-amber-600 mb-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, { className: "size-5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-semibold uppercase tracking-wider text-amber-600",
							children: "Purchases"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl sm:text-2xl font-semibold tracking-tight",
						children: "All Purchases"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-sm text-muted-foreground mt-1",
						children: [meta?.total ?? list.length, " transactions"]
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						onClick: () => router3.visit("/returns/purchase"),
						className: "gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hidden sm:inline",
							children: "Return"
						})]
					}), canCreate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						onClick: () => router3.visit("/purchases/new"),
						className: "gap-1.5 shadow-sm h-9",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hidden sm:inline",
							children: "New Purchase"
						})]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex-1 max-w-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						placeholder: "Search by invoice or supplier...",
						value: search,
						onChange: (e) => setSearch(e.target.value),
						className: "w-full h-10 pl-9 pr-3 rounded-xl border border-input bg-background text-sm outline-none focus:border-ring transition-colors"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1.5 overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0 no-scrollbar",
					children: [
						"all",
						"received",
						"pending"
					].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => setFilterStatus(s),
						className: cn("text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors shrink-0", filterStatus === s ? "bg-foreground text-background border-foreground" : "bg-background text-muted-foreground border-border hover:text-foreground"),
						children: s === "all" ? "All" : s.charAt(0).toUpperCase() + s.slice(1)
					}, s))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border-t border-border pt-3 flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DateFilter, {
					value: dateFilter,
					onChange: handleDateChange
				}), (dateFilter.dateFrom || dateFilter.dateTo) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => handleDateChange({
						dateFrom: "",
						dateTo: "",
						quick: ""
					}),
					className: "text-xs text-muted-foreground hover:text-foreground underline transition-colors",
					children: "Clear"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BulkActionBar, {
				count: selection.selected.length,
				onClear: selection.clear,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						className: "gap-1.5 h-8",
						onClick: handleBulkPrint,
						disabled: busy !== null,
						children: [busy === "print" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "size-3.5" }), "Print"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						className: "gap-1.5 h-8",
						onClick: handleBulkShare,
						disabled: busy !== null,
						children: [busy === "share" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "size-3.5" }), "Share"]
					}),
					canBulkDelete && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						className: "gap-1.5 h-8 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-red-800 dark:hover:bg-red-950/20",
						onClick: () => setConfirmOpen(true),
						disabled: busy !== null,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5" }), " Delete"]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hidden md:block rounded-xl border border-border overflow-hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-b border-border bg-muted/30",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
									className: "w-10",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Checkbox, {
										checked: selection.allSelected,
										onCheckedChange: selection.toggleAll,
										"aria-label": "Select all purchases on this page"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Supplier" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Invoice" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Status" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
									className: "text-right",
									children: "Total"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
									className: "text-right",
									children: "Paid"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Payment" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { children: "Date" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { className: "w-10" })
							]
						}) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
							colSpan: 9,
							className: "text-center py-16 text-sm text-muted-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, { className: "size-8 text-muted-foreground/50" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "No purchases found." })]
							})
						}) }) : filtered.map((bill) => {
							const sCls = statusBadge[bill.status] || statusBadge.received;
							const pCls = payBadge[bill.payment_status] || payBadge.paid;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-border last:border-b-0 hover:bg-muted/30 transition-colors group cursor-pointer",
								onClick: () => router3.visit(`/purchases/${bill.id}`),
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-4 py-3.5",
										onClick: (e) => e.stopPropagation(),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Checkbox, {
											checked: selection.isSelected(bill.id),
											onCheckedChange: () => selection.toggle(bill.id),
											"aria-label": `Select ${bill.invoice_ref}`
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-4 py-3.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sm font-medium text-foreground",
											children: bill.supplier_name
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-4 py-3.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
											className: "text-xs font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded",
											children: bill.invoice_ref
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-4 py-3.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: cn("text-xs font-medium px-1.5 py-0.5 rounded", sCls),
											children: bill.status.charAt(0).toUpperCase() + bill.status.slice(1)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-4 py-3.5 text-right",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sm font-semibold tabular-nums",
											children: formatCurrency(bill.total_amount)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-4 py-3.5 text-right",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sm text-muted-foreground tabular-nums",
											children: formatCurrency(bill.amount_paid)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-4 py-3.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: cn("text-xs font-medium", pCls),
											children: bill.payment_status.charAt(0).toUpperCase() + bill.payment_status.slice(1)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-4 py-3.5 text-sm text-muted-foreground",
										children: formatDate(bill.date)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-4 py-3.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-4 text-muted-foreground/0 group-hover:text-muted-foreground transition-colors" })
									})
								]
							}, bill.id);
						}) }),
						filtered.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tfoot", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-t-2 border-border bg-muted/20",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									colSpan: 4,
									className: "px-4 py-3 text-sm font-medium text-foreground",
									children: [
										filtered.length,
										" purchase",
										filtered.length !== 1 ? "s" : ""
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3 text-right",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-bold text-foreground tabular-nums",
										children: formatCurrency(totalAmount)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { colSpan: 4 })
							]
						}) })
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "md:hidden space-y-2",
				children: filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center py-16",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShoppingBag, { className: "size-10 text-muted-foreground/50 mx-auto mb-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: "No purchases found."
					})]
				}) : filtered.map((bill) => {
					const pCls = payBadge[bill.payment_status] || payBadge.paid;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						className: "transition-all hover:shadow-md",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
							className: "p-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start justify-between mb-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3 min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Checkbox, {
												checked: selection.isSelected(bill.id),
												onCheckedChange: () => selection.toggle(bill.id),
												"aria-label": `Select ${bill.invoice_ref}`,
												className: "mt-1 shrink-0"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												onClick: () => router3.visit(`/purchases/${bill.id}`),
												className: "flex items-center gap-3 min-w-0 text-left group",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "size-10 rounded-xl bg-muted flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, { className: "size-5 text-muted-foreground" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
														className: "text-sm font-semibold text-foreground leading-snug truncate",
														children: bill.supplier_name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
														className: "text-[11px] font-mono text-muted-foreground",
														children: bill.invoice_ref
													})]
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											onClick: () => router3.visit(`/purchases/${bill.id}`),
											"aria-label": `Open ${bill.invoice_ref}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "size-4 text-muted-foreground/30 mt-1 shrink-0" })
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-3 gap-2 mb-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg bg-muted/50 px-2.5 py-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[10px] text-muted-foreground",
													children: "Status"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: cn("text-xs font-medium mt-0.5", statusText[bill.status] || statusText.received),
													children: bill.status.charAt(0).toUpperCase() + bill.status.slice(1)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg bg-muted/50 px-2.5 py-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[10px] text-muted-foreground",
													children: "Total"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-xs font-semibold mt-0.5 tabular-nums",
													children: formatCurrency(bill.total_amount)
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-lg bg-muted/50 px-2.5 py-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[10px] text-muted-foreground",
													children: "Payment"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: cn("text-xs font-medium mt-0.5", pCls),
													children: bill.payment_status.charAt(0).toUpperCase() + bill.payment_status.slice(1)
												})]
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-xs text-muted-foreground",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatDate(bill.date) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [formatCurrency(bill.amount_paid), " paid"] })]
									})
								]
							})
						})
					}, bill.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmActionDialog, {
				open: confirmOpen,
				onOpenChange: setConfirmOpen,
				title: `Delete ${selection.selected.length} purchase${selection.selected.length === 1 ? "" : "s"}?`,
				description: "Stock and ledger entries will be reversed. Bills whose products have later inventory movements cannot be deleted and will be reported.",
				confirmLabel: `Delete ${selection.selected.length}`,
				onConfirm: handleBulkDelete
			})
		]
	});
}
function Th({ children, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
		className: cn("px-4 py-3 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider", className),
		children
	});
}
//#endregion
export { PurchasesListPage as default };
