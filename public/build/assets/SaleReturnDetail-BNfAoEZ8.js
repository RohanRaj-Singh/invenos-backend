import { i as router3, n as Link_default, o as usePage } from "./index.esm-DzyjH29e.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as ExternalLink } from "./external-link-BeGckZzO.js";
import { t as Printer } from "./printer-SCaoHvv-.js";
import { t as RotateCcw } from "./rotate-ccw-DB3zy8KA.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { r as formatDate, t as formatCurrency } from "./app-FcS__GHb.js";
import { i as CardTitle, n as CardContent, r as CardHeader, t as Card } from "./card-0U3SQ0m7.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
//#region resources/js/Pages/returns/SaleReturnDetail.tsx
var import_jsx_runtime = require_jsx_runtime();
var STATUS_CLASSES = {
	pending: "bg-amber-50 text-amber-700 border-amber-200",
	completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
	cancelled: "bg-muted text-muted-foreground",
	reversed: "bg-red-50 text-red-700 border-red-200"
};
function SaleReturnDetailPage() {
	const { props } = usePage();
	const raw = props.return;
	if (!raw) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-center justify-center py-24 text-sm text-muted-foreground",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-12 text-muted-foreground/30 mb-4" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-lg font-semibold text-foreground mb-1",
					children: "Return Not Found"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mb-4",
					children: "This return transaction doesn't exist."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
					href: "/sales/returns",
					className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted transition-colors",
					children: "Back to Sale Returns"
				})
			]
		})
	});
	const items = (raw.items || []).map((item) => ({
		id: item.id,
		productName: item.product_name,
		returnedQty: Number(item.quantity || 0),
		unitName: item.packaging_name || "Unit",
		refundAmount: Number(item.total || 0),
		condition: item.restock ? "resellable" : "damaged"
	}));
	const totalUnits = items.reduce((sum, item) => sum + item.returnedQty, 0);
	const date = raw.return_date ? String(raw.return_date).slice(0, 10) : "";
	const contactName = raw.contact?.name || raw.reference?.customer_name || "Walk-in Customer";
	const originalInvoice = raw.reference?.invoice_number;
	const act = (action) => {
		router3.post(`/returns/${raw.id}/${action}`, {}, { preserveScroll: true });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => router3.visit("/sales/returns"),
					className: "inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Back to Sale Returns" })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
						href: `/returns/${raw.id}/print`,
						className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "size-3.5" }), " Print"]
					}), raw.reference_id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
						href: `/sales/${raw.reference_id}`,
						className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-3.5" }), " View Original Sale"]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "size-12 sm:size-14 rounded-xl bg-gradient-to-br from-amber-500/20 to-amber-500/5 flex items-center justify-center shrink-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-6 sm:size-7 text-amber-600 dark:text-amber-400" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-3 flex-wrap",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "text-xl sm:text-2xl font-semibold tracking-tight",
									children: raw.return_number
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
									variant: "outline",
									className: "text-[10px] bg-amber-50 text-amber-700 border-amber-200 px-2 py-0 h-5 font-medium",
									children: "Sale Return"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
									variant: "outline",
									className: cn("text-[10px] px-2 py-0 h-5 font-medium", STATUS_CLASSES[raw.status] || ""),
									children: raw.status
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 mt-1 text-sm text-muted-foreground flex-wrap",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-foreground",
									children: contactName
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatDate(date) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "·" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: raw.created_by })
							]
						}),
						originalInvoice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link_default, {
								href: `/sales/${raw.reference_id}`,
								className: "text-xs text-primary hover:underline inline-flex items-center gap-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-3" }),
									" Original: ",
									originalInvoice
								]
							})
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 sm:grid-cols-4 gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "Items Returned",
						value: `${items.length}`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "Total Units",
						value: `${totalUnits}`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "Total Refund",
						value: formatCurrency(Number(raw.refund_amount || 0)),
						bold: true
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatCard, {
						label: "Refund Method",
						value: raw.refund_method || "—",
						positive: true
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardTitle, { children: [
				"Returned Items (",
				items.length,
				")"
			] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-12 gap-3 px-3 py-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "col-span-5",
							children: "Product"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "col-span-2 text-center",
							children: "Returned"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "col-span-2 text-right",
							children: "Price"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "col-span-3 text-right",
							children: "Refund"
						})
					]
				}), items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-12 gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/50 transition-colors text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "col-span-5 font-medium text-foreground truncate",
							children: item.productName
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "col-span-2 text-center text-muted-foreground",
							children: [
								item.returnedQty,
								" ",
								item.unitName
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "col-span-2 text-right text-muted-foreground",
							children: formatCurrency(item.refundAmount / Math.max(1, item.returnedQty))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "col-span-3 text-right font-semibold text-amber-600 dark:text-amber-400",
							children: formatCurrency(item.refundAmount)
						})
					]
				}, item.id))]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 pt-3 border-t border-border flex justify-between text-sm font-semibold px-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total Return Value" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-amber-600 dark:text-amber-400",
					children: formatCurrency(Number(raw.grand_total || 0))
				})]
			})] })] }),
			raw.status === "pending" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-end gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ButtonAction, {
					variant: "outline",
					onClick: () => act("cancel"),
					children: "Cancel Return"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ButtonAction, {
					onClick: () => act("complete"),
					children: "Complete Return"
				})]
			}),
			raw.status === "completed" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex items-center justify-end",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ButtonAction, {
					variant: "outline",
					onClick: () => act("reverse"),
					children: "Reverse Return"
				})
			})
		]
	});
}
function StatCard({ label, value, bold, positive }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		size: "sm",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
			className: "p-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "text-[11px] text-muted-foreground uppercase tracking-wider mb-1",
				children: label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: cn("text-lg tracking-tight", bold ? "font-bold" : "font-semibold", positive && "text-emerald-600 dark:text-emerald-400"),
				children: value
			})]
		})
	});
}
function ButtonAction({ children, onClick, variant }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		onClick,
		className: cn("px-4 py-2 text-sm font-medium rounded-lg transition-colors", variant === "outline" ? "border border-border hover:bg-muted" : "bg-primary text-primary-foreground hover:bg-primary/90"),
		children
	});
}
//#endregion
export { SaleReturnDetailPage as default };
