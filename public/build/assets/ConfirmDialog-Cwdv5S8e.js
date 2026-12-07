import { t as CircleCheck } from "./circle-check-DoVrqruV.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { t as formatCurrency } from "./app-FcS__GHb.js";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, r as DialogDescription, t as Dialog } from "./dialog-DcxXwhj1.js";
//#region resources/js/domain/transactions/payment-domain.ts
/**
* Read the amount field as a number. A non-numeric entry is zero.
*/
function parseTendered(raw) {
	const value = parseFloat(String(raw ?? ""));
	if (!Number.isFinite(value) || value <= 0) return 0;
	return round2(value);
}
/**
* The amount actually handed over.
*
* An empty field means "exactly the bill", which is what the amount input's
* placeholder has always promised and what the average sale does. Every surface
* must resolve it the same way: the drawer used to show a zero-received credit
* sale for a blank field while the request recorded the full total.
*
* A deliberate zero stays zero (that is the credit action), so `'0'` and `0`
* are never treated as blank.
*/
function resolveTendered(raw, grandTotal) {
	if (String(raw ?? "").trim() === "") return round2(Math.max(0, grandTotal));
	return parseTendered(raw);
}
function round2(value) {
	return Math.round((value + Number.EPSILON) * 100) / 100;
}
/**
* Mirror of the server's tender arithmetic (SaleService / PurchaseService).
* Only the applied amount settles the bill; change is returned and never
* counted as a payment.
*
* The excess is either change (handed back) or an advance (held on account).
* Both are never revenue: the bill is settled by `applied` alone.
*/
function computeTenderSummary(received, grandTotal, outcome = "change") {
	const safeReceived = Math.max(0, round2(received));
	const total = Math.max(0, grandTotal);
	const applied = round2(Math.min(safeReceived, total));
	const excess = round2(Math.max(0, safeReceived - total));
	const retainAsAdvance = outcome === "advance" && total > 0;
	return {
		received: safeReceived,
		applied,
		change: retainAsAdvance ? 0 : excess,
		advance: retainAsAdvance ? excess : 0,
		outstanding: round2(Math.max(0, total - applied))
	};
}
//#endregion
//#region resources/js/features/transactions/payment/PaymentSummary.tsx
var import_jsx_runtime = require_jsx_runtime();
/**
* The numbers a cashier has to reconcile before confirming.
*
* One component for every payment surface, so the desktop bar, the mobile
* drawer and the confirm dialog cannot present the same financial state
* differently. It never calculates: `applied`, `change`, `advance` and
* `outstanding` are computed once in domain/transactions/payment-domain.ts and
* passed in.
*
* The inline variant stacks the label above the value. Laid out as
* label-then-value pairs on one line the figures ran together into a
* sentence, and the cashier had to read it word by word to tell the change
* from the applied amount.
*/
function PaymentSummary({ grandTotal, received, applied, change, outstanding, advance = 0, documentLabel, hideTotal = false, variant = "block", className }) {
	const rows = [];
	if (!hideTotal) rows.push({
		label: `${documentLabel} Total`,
		value: grandTotal
	});
	rows.push({
		label: "Received",
		value: received
	});
	rows.push({
		label: "Applied",
		value: applied
	});
	if (advance > 0) rows.push({
		label: "Advance",
		value: advance,
		tone: "text-blue-600"
	});
	else rows.push({
		label: "Change",
		value: change,
		tone: change > 0 ? "text-emerald-600" : void 0
	});
	rows.push({
		label: "Remaining",
		value: outstanding,
		tone: outstanding > 0 ? "text-amber-600" : void 0
	});
	if (variant === "inline") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("flex flex-wrap items-stretch gap-x-4 gap-y-2", className),
		children: rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "text-[10px] font-medium uppercase tracking-wide text-muted-foreground",
				children: row.label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: cn("text-sm font-semibold tabular-nums leading-tight", row.tone),
				children: formatCurrency(row.value)
			})]
		}, row.label))
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("rounded-xl border border-border divide-y divide-border text-sm", className),
		children: rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between px-4 py-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted-foreground",
				children: row.label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: cn("font-semibold tabular-nums", row.tone),
				children: formatCurrency(row.value)
			})]
		}, row.label))
	});
}
//#endregion
//#region resources/js/features/transactions/dialogs/ConfirmDialog.tsx
function ConfirmTransactionDialog({ open, onOpenChange, itemCount, items, subtotal, discount = 0, grandTotal, amountPaid, partyName, showParty, paymentMethod, title = "Confirm Sale", actionLabel = "Confirm Sale", documentLabel = "Sale", partyLabel = "Customer", onConfirm, processing = false, tenderOutcome = "change" }) {
	const tender = computeTenderSummary(resolveTendered(amountPaid, grandTotal), grandTotal, tenderOutcome);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-md gap-0 p-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, {
				className: "p-5 pb-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
					className: "text-base",
					children: title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogDescription, {
					className: "text-xs",
					children: [showParty && partyName && `${partyLabel}: ${partyName}`, paymentMethod && ` · ${paymentMethod}`]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5 space-y-3",
				children: [
					items && items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-border overflow-hidden",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "bg-muted/30",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-1.5 text-left text-[10px] font-semibold text-muted-foreground uppercase",
										children: "Item"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-1.5 text-center text-[10px] font-semibold text-muted-foreground uppercase w-12",
										children: "Qty"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-1.5 text-right text-[10px] font-semibold text-muted-foreground uppercase w-20",
										children: "Total"
									})
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: items.map((item, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-t border-border",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										className: "px-3 py-1.5 text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium text-foreground",
											children: item.name
										}), item.unitName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-muted-foreground ml-1",
											children: ["· ", item.unitName]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-1.5 text-xs text-center tabular-nums",
										children: item.qty
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "px-3 py-1.5 text-xs text-right font-medium tabular-nums",
										children: formatCurrency(item.total)
									})
								]
							}, i)) })]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-muted/30 p-4 space-y-1.5 text-sm",
						children: [
							subtotal !== void 0 && discount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted-foreground",
									children: "Subtotal"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium",
									children: formatCurrency(subtotal)
								})]
							}),
							discount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted-foreground",
									children: "Discount"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-medium text-amber-600",
									children: ["-", formatCurrency(discount)]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted-foreground",
									children: "Grand Total"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold text-foreground",
									children: formatCurrency(grandTotal)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentSummary, {
								className: "mt-2 border-0 border-t border-border divide-y-0 px-0",
								grandTotal,
								received: tender.received,
								applied: tender.applied,
								change: tender.change,
								advance: tender.advance,
								outstanding: tender.outstanding,
								documentLabel,
								hideTotal: true
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							className: "flex-1 h-10",
							onClick: () => onOpenChange(false),
							children: "Back"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							className: "flex-1 h-10 gap-1.5 shadow-sm",
							disabled: processing,
							onClick: () => {
								onOpenChange(false);
								onConfirm();
							},
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-4" }),
								" ",
								processing ? "Processing..." : actionLabel
							]
						})]
					})
				]
			})]
		})
	});
}
//#endregion
export { resolveTendered as i, PaymentSummary as n, computeTenderSummary as r, ConfirmTransactionDialog as t };
