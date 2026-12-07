import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as formatCurrency } from "./app-FcS__GHb.js";
import { r as visibilityOf, t as BusinessHeader } from "./BusinessHeader-BDuZMVvd.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ZoomIn = createLucideIcon("zoom-in", [
	["circle", {
		cx: "11",
		cy: "11",
		r: "8",
		key: "4ej97u"
	}],
	["line", {
		x1: "21",
		x2: "16.65",
		y1: "21",
		y2: "16.65",
		key: "13gj7c"
	}],
	["line", {
		x1: "11",
		x2: "11",
		y1: "8",
		y2: "14",
		key: "1vmskp"
	}],
	["line", {
		x1: "8",
		x2: "14",
		y1: "11",
		y2: "11",
		key: "durymu"
	}]
]);
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ZoomOut = createLucideIcon("zoom-out", [
	["circle", {
		cx: "11",
		cy: "11",
		r: "8",
		key: "4ej97u"
	}],
	["line", {
		x1: "21",
		x2: "16.65",
		y1: "21",
		y2: "16.65",
		key: "13gj7c"
	}],
	["line", {
		x1: "8",
		x2: "14",
		y1: "11",
		y2: "11",
		key: "durymu"
	}]
]);
//#endregion
//#region resources/js/features/printing/components/InvoiceMeta.tsx
var import_jsx_runtime = require_jsx_runtime();
function InvoiceMeta({ label, value, highlight }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center gap-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-xs text-gray-400 uppercase tracking-wide",
			children: [label, ":"]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: `text-sm ${highlight ? "font-bold text-gray-900" : "font-medium text-gray-700"}`,
			children: value
		})]
	});
}
function formatDisplayDate(dateStr) {
	if (!dateStr) return "—";
	try {
		const d = new Date(dateStr);
		if (isNaN(d.getTime())) return dateStr;
		return `${d.getDate().toString().padStart(2, "0")} ${[
			"Jan",
			"Feb",
			"Mar",
			"Apr",
			"May",
			"Jun",
			"Jul",
			"Aug",
			"Sep",
			"Oct",
			"Nov",
			"Dec"
		][d.getMonth()]} ${d.getFullYear()}`;
	} catch {
		return dateStr;
	}
}
function PaymentBadge({ status }) {
	const c = {
		paid: {
			label: "Paid",
			cls: "text-emerald-700 bg-emerald-50 border-emerald-200"
		},
		partial: {
			label: "Partial",
			cls: "text-amber-700 bg-amber-50 border-amber-200"
		},
		unpaid: {
			label: "Unpaid",
			cls: "text-red-700 bg-red-50 border-red-200"
		},
		pending: {
			label: "Pending",
			cls: "text-gray-700 bg-gray-50 border-gray-200"
		},
		received: {
			label: "Received",
			cls: "text-blue-700 bg-blue-50 border-blue-200"
		}
	}[status] || {
		label: status,
		cls: "text-gray-700 bg-gray-50 border-gray-200"
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${c.cls}`,
		children: c.label
	});
}
//#endregion
//#region resources/js/features/printing/components/DocumentMeta.tsx
/**
* The party and document metadata block every sheet document opens with.
*
* Shared by the print pages and the settings preview so the two cannot drift:
* a field hidden in one is hidden in both, and the preview shows the same
* customer, number, date and prepared-by the paper will.
*/
function DocumentMeta({ document, partyLabel, partyName, partyPhone, partyAddress, partyFallback, numberLabel, number, date, createdAt, paymentStatus, status, preparedBy, preparedByLabel = "Prepared by" }) {
	const v = visibilityOf(document);
	const show = (key, def = true) => v[key] ?? def;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-start justify-between mb-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
			show("show_party_name") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-gray-400 uppercase tracking-wide mb-1",
				children: partyLabel
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-base font-bold text-gray-900",
				children: partyName || partyFallback || "—"
			})] }),
			show("show_party_phone") && partyPhone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-gray-600",
				children: partyPhone
			}),
			show("show_party_address") && partyAddress && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-gray-600",
				children: partyAddress
			}),
			show("show_prepared_by") && preparedBy && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-gray-400 uppercase tracking-wide mb-1",
					children: preparedByLabel
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-gray-600",
					children: preparedBy
				})]
			})
		] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "text-right space-y-1",
			children: [
				show("show_document_number") && number && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceMeta, {
					label: numberLabel,
					value: number,
					highlight: true
				}),
				show("show_date") && date && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceMeta, {
					label: "Date",
					value: formatDisplayDate(date)
				}),
				show("show_time") && createdAt && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceMeta, {
					label: "Time",
					value: new Date(createdAt).toLocaleTimeString()
				}),
				status ? show("show_payment_status") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "inline-block text-xs font-medium capitalize bg-gray-100 rounded px-2 py-0.5 mt-2",
					children: status
				}) : paymentStatus ? show("show_payment_status") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center justify-end gap-2 mt-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentBadge, { status: paymentStatus })
				}) : null
			]
		})]
	});
}
//#endregion
//#region resources/js/features/printing/components/InvoiceItemsTable.tsx
/** Items table with column visibility controlled by the print profile. */
function InvoiceItemsTable({ items, document }) {
	if (items.length === 0) return null;
	const v = visibilityOf(document);
	const show = (key, def = true) => v[key] ?? def;
	const showSku = show("show_item_sku", false);
	const showBarcode = show("show_item_barcode", false);
	const showUnit = show("show_item_unit");
	const showPrice = show("show_item_price");
	const showDisc = show("show_item_discount");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "overflow-x-auto print:overflow-visible",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
			className: "w-full print:min-w-0 border-collapse text-xs sm:text-sm mb-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
				className: "border-b-2 border-gray-800",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "py-2 pr-1 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-8",
						children: "#"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500",
						style: { width: showDisc ? "34%" : "44%" },
						children: "Product"
					}),
					showSku && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "hidden sm:table-cell print:table-cell py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-20",
						children: "SKU"
					}),
					showBarcode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "hidden sm:table-cell print:table-cell py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-24",
						children: "Barcode"
					}),
					showUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "hidden sm:table-cell print:table-cell py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-14",
						children: "Unit"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "py-2 pr-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-16",
						children: "Qty"
					}),
					showPrice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "py-2 pr-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-20",
						children: "Price"
					}),
					showDisc && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "hidden sm:table-cell print:table-cell py-2 pr-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-14",
						children: "Disc"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "py-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-22",
						children: "Total"
					})
				]
			}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
				className: "border-b border-gray-200 avoid-break",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "py-1.5 sm:py-2 pr-1 text-gray-500 align-top",
						children: item.sr
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "py-1.5 sm:py-2 pr-2 text-gray-900 align-top",
						style: { wordBreak: "break-word" },
						children: item.name
					}),
					showSku && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "hidden sm:table-cell print:table-cell py-1.5 sm:py-2 pr-2 text-gray-600 align-top",
						children: item.sku || "—"
					}),
					showBarcode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "hidden sm:table-cell print:table-cell py-1.5 sm:py-2 pr-2 text-gray-600 align-top",
						style: { wordBreak: "break-all" },
						children: item.barcode || "—"
					}),
					showUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "hidden sm:table-cell print:table-cell py-1.5 sm:py-2 pr-2 text-gray-600 align-top",
						children: item.unit
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "py-1.5 sm:py-2 pr-2 text-right text-gray-900 align-top tabular-nums",
						children: item.quantity
					}),
					showPrice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "py-1.5 sm:py-2 pr-2 text-right text-gray-900 align-top tabular-nums",
						children: formatCurrency(item.unitPrice)
					}),
					showDisc && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "hidden sm:table-cell print:table-cell py-1.5 sm:py-2 pr-2 text-right text-gray-500 align-top tabular-nums",
						children: item.discountLabel || "—"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: `py-1.5 sm:py-2 text-right text-gray-900 font-semibold align-top tabular-nums ${showDisc ? "" : "w-24"}`,
						children: formatCurrency(item.total)
					})
				]
			}, item.sr)) })]
		})
	});
}
//#endregion
//#region resources/js/features/printing/components/InvoiceTotals.tsx
/** Totals section — line visibility controlled by the print profile. */
function InvoiceTotals({ subtotal, discount, grandTotal, amountPaid, outstanding, paymentStatus, paymentMethod, amountTendered = 0, advance = 0, change = 0, document }) {
	const v = visibilityOf(document);
	const show = (key, def = true) => v[key] ?? def;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mt-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("table", {
			className: "w-72 ml-auto border-collapse text-sm",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [
				show("show_subtotal") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 pr-4 text-gray-600 text-right",
					children: "Subtotal"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 text-right font-medium text-gray-900 w-28 tabular-nums",
					children: formatCurrency(subtotal)
				})] }),
				show("show_discount") && discount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 pr-4 text-gray-600 text-right",
					children: "Discount"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
					className: "py-1 text-right font-medium text-red-600 tabular-nums",
					children: ["-", formatCurrency(discount)]
				})] }),
				show("show_grand_total") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: "border-t-2 border-gray-800",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "py-2 pr-4 text-gray-800 font-bold text-right",
						children: "Grand Total"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "py-2 text-right font-bold text-gray-900 tabular-nums",
						children: formatCurrency(grandTotal)
					})]
				}),
				show("show_amount_tendered") && amountTendered > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 pr-4 text-gray-600 text-right",
					children: "Amount Tendered"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 text-right font-medium text-gray-900 tabular-nums",
					children: formatCurrency(amountTendered)
				})] }),
				show("show_amount_applied") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 pr-4 text-gray-600 text-right",
					children: "Amount Applied"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 text-right font-medium text-gray-900 tabular-nums",
					children: formatCurrency(amountPaid)
				})] }),
				show("show_advance") && advance > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 pr-4 text-gray-600 text-right",
					children: "Advance Held"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 text-right font-semibold text-blue-700 tabular-nums",
					children: formatCurrency(advance)
				})] }),
				show("show_change") && change > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 pr-4 text-gray-600 text-right",
					children: "Change Returned"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 text-right font-semibold text-emerald-700 tabular-nums",
					children: formatCurrency(change)
				})] }),
				show("show_outstanding") && outstanding > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 pr-4 text-gray-600 text-right",
					children: "Outstanding"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 text-right font-semibold text-amber-700 tabular-nums",
					children: formatCurrency(outstanding)
				})] }),
				(show("show_payment_status") || show("show_payment_method")) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
					className: "border-t border-gray-300",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						colSpan: 2,
						className: "py-1 text-right",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-x-2",
							children: [show("show_payment_status") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-medium text-gray-600 capitalize",
								children: paymentStatus
							}), show("show_payment_method") && paymentMethod && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs text-gray-400",
								children: ["via ", paymentMethod]
							})]
						})
					})
				})
			] })
		})
	});
}
//#endregion
//#region resources/js/features/printing/components/InvoiceFooter.tsx
/**
* Footer — notes, thank-you message, terms and signatures.
*
* The header/footer/terms text can come from the profile's text settings; a
* profile that has not set them falls back to whatever the company configured,
* which is why the server resolves the final strings into the context.
*/
function InvoiceFooter({ notes, document, documentNumber }) {
	const v = visibilityOf(document);
	const show = (key, def = true) => v[key] ?? def;
	const headerText = document.config.text.header_text ?? "";
	const footerText = document.config.text.footer_text ?? "";
	const terms = document.config.text.terms ?? "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mt-8 pt-4 border-t border-gray-300 text-center",
		children: [
			show("show_terms") && notes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-gray-600 mb-2 italic",
				children: notes
			}),
			show("show_header_text") && headerText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-gray-500 font-medium",
				children: headerText
			}),
			show("show_footer_text") && footerText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-gray-400 mt-1 whitespace-pre-line",
				children: footerText
			}),
			show("show_terms") && terms && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 pt-3 border-t border-gray-200",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[10px] text-gray-400 uppercase tracking-wide mb-1",
					children: "Terms & Conditions"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-gray-500 whitespace-pre-line",
					children: terms
				})]
			}),
			show("show_signatures", false) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex justify-between mt-6 text-xs text-gray-500",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-32 border-t border-gray-400 pt-1",
							children: "Customer Signature"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-32 border-t border-gray-400 pt-1",
							children: "Authorized Signature"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-center",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-32 border-t border-gray-400 pt-1",
							children: "Received By"
						})
					})
				]
			}),
			documentNumber && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-[10px] text-gray-400 mt-4",
				children: [document.branding.business_name || "Invenos", show("show_document_number") ? ` · ${documentNumber}` : ""]
			})
		]
	});
}
//#endregion
//#region resources/js/features/printing/components/ReceiptBody.tsx
/**
* A thermal counter receipt's body.
*
* Mirrors the structure of documents/thermal-receipt.blade.php — centred
* identity, dashed rules, name-over-price item blocks, TOTAL row, centred
* footer, no signature block — so the workspace preview and the receipt print
* page both look like the PDF the engine produces.
*/
function ReceiptBody({ ctx, transaction: t, items }) {
	const v = ctx.config.visibility;
	const show = (key, def = true) => v[key] ?? def;
	const b = ctx.branding;
	const logoWidth = ctx.config.branding.logo_width_mm;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "text-center",
			children: [
				show("show_business_logo") && b.business_logo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: b.business_logo,
					alt: "",
					className: "object-contain mx-auto mb-1",
					style: {
						width: `${logoWidth}mm`,
						maxWidth: "90%",
						maxHeight: "28px"
					}
				}),
				show("show_business_name") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-[12px] font-bold",
					children: b.business_name || "Invenos"
				}),
				show("show_business_address") && b.address && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-[8px] text-muted-foreground",
					children: b.address
				}),
				show("show_business_phone") && b.phone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-[8px] text-muted-foreground",
					children: b.phone
				}),
				show("show_tax_number") && b.tax_number && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-[8px] text-muted-foreground",
					children: ["NTN: ", b.tax_number]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "border-t border-dashed my-1.5" }),
				show("show_header_text") && ctx.config.text.header_text && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-[8px] text-muted-foreground",
					children: ctx.config.text.header_text
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "border-t border-solid border-gray-900 my-1.5" }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-0.5",
			children: [
				show("show_document_number") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Receipt",
					value: t.invoice_number ?? "—",
					strong: true
				}),
				show("show_date") && t.date && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Date",
					value: receiptDate(t.date)
				}),
				show("show_time") && t.created_at && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Time",
					value: receiptTime(t.created_at)
				}),
				show("show_party_name") && (t.customer?.name || t.customer_name) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Customer",
					value: t.customer?.name ?? t.customer_name
				}),
				show("show_party_phone") && t.customer?.phone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Phone",
					value: t.customer.phone
				}),
				show("show_prepared_by") && t.created_by && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Served by",
					value: t.created_by
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "border-t border-solid border-gray-900 my-1.5" }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "space-y-1.5",
			children: items.map((item, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "font-bold break-words",
					children: item.name
				}),
				show("show_item_barcode", false) && item.barcode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "text-[7px] text-muted-foreground break-all",
					children: item.barcode
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-gray-600",
						children: [
							item.quantity,
							show("show_item_unit") ? ` ${item.unit}` : "",
							show("show_item_price") ? ` @ ${formatCurrency(item.unitPrice)}` : "",
							show("show_item_discount") && item.discountLabel ? ` −${item.discountLabel}` : ""
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-bold whitespace-nowrap",
						children: formatCurrency(item.total)
					})]
				})
			] }, i))
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "border-t border-solid border-gray-900 my-1.5" }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-0.5",
			children: [
				show("show_subtotal") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Subtotal",
					value: formatCurrency(t.subtotal ?? 0)
				}),
				show("show_discount") && (t.discount ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Discount",
					value: `−${formatCurrency(t.discount ?? 0)}`
				}),
				show("show_grand_total") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between text-[11.5px] font-bold pt-0.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "TOTAL" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatCurrency(t.grand_total ?? 0) })]
				}),
				show("show_amount_tendered") && (t.amount_tendered ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Tendered",
					value: formatCurrency(t.amount_tendered ?? 0)
				}),
				show("show_amount_applied") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Paid",
					value: formatCurrency(t.amount_paid ?? 0)
				}),
				show("show_advance") && (t.advance_amount ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Advance held",
					value: formatCurrency(t.advance_amount ?? 0)
				}),
				show("show_change") && (t.change_amount ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Change",
					value: formatCurrency(t.change_amount ?? 0)
				}),
				show("show_outstanding") && (t.outstanding_balance ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Outstanding",
					value: formatCurrency(t.outstanding_balance ?? 0),
					strong: true
				}),
				show("show_payment_method") && t.payment_method && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Method",
					value: capitalize(t.payment_method)
				}),
				show("show_payment_status") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptRow, {
					label: "Status",
					value: String(t.payment_status ?? "").toUpperCase()
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "border-t border-dashed my-1.5" }),
		show("show_terms") && t.notes && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-[8px] text-muted-foreground",
			children: t.notes
		}),
		show("show_footer_text") && ctx.config.text.footer_text && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-[8px] text-muted-foreground text-center",
			children: ctx.config.text.footer_text
		}),
		show("show_terms") && ctx.config.text.terms && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "text-[8px] text-muted-foreground",
			children: ctx.config.text.terms
		}),
		show("show_print_date", false) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-1 text-center text-[8px] text-muted-foreground",
			children: ["Printed ", receiptStamp()]
		})
	] });
}
function receiptDate(value) {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return value;
	return date.toLocaleDateString("en-GB", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function receiptTime(value) {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return value;
	return date.toLocaleTimeString("en-US", {
		hour: "2-digit",
		minute: "2-digit",
		hour12: true
	});
}
function receiptStamp() {
	const now = (/* @__PURE__ */ new Date()).toISOString();
	return `${receiptDate(now)}, ${receiptTime(now)}`;
}
function capitalize(value) {
	return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}
function ReceiptRow({ label, value, strong = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-baseline justify-between gap-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted-foreground",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: `${strong ? "font-bold" : "font-medium"} text-right`,
			children: value
		})]
	});
}
//#endregion
//#region resources/js/features/printing/components/PaymentBody.tsx
var methodLabels = {
	cash: "Cash",
	easypaisa: "Easypaisa",
	jazzcash: "JazzCash",
	card: "Card",
	transfer: "Bank Transfer"
};
/**
* A payment acknowledgement's body.
*
* One amount, one method and the note that explains it — the same shape the
* payment PDF draws. Party and reference metadata live in DocumentMeta so this
* component stays about the money itself.
*/
function PaymentBody({ ctx, transaction: p, compact = false }) {
	const v = visibilityOf(ctx);
	const show = (key, def = true) => v[key] ?? def;
	const label = String(p.direction ?? "in").toLowerCase() === "in" ? "Amount Received" : "Amount Paid";
	const method = methodLabels[p.method] || p.method || "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `text-center ${compact ? "py-4 mb-3 border-y border-dashed" : "py-6 mb-5 border-y border-gray-200"}`,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-gray-400 uppercase tracking-wide mb-1",
					children: label
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: `font-bold text-gray-900 ${compact ? "text-lg" : "text-3xl"}`,
					children: formatCurrency(p.amount ?? 0)
				}),
				show("show_payment_method") && method && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-gray-500 mt-1",
					children: method
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `grid gap-4 mb-5 ${compact ? "grid-cols-2" : "grid-cols-3"}`,
			children: [show("show_payment_method") && method && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-gray-400 uppercase tracking-wide",
				children: "Method"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-medium text-gray-900 mt-0.5",
				children: method
			})] }), show("show_date") && p.date && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-gray-400 uppercase tracking-wide",
				children: "Date"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-medium text-gray-900 mt-0.5",
				children: new Date(p.date).toLocaleDateString()
			})] })]
		}),
		show("show_terms") && p.description && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-gray-400 uppercase tracking-wide mb-1",
				children: "Note"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-gray-700 bg-gray-50 rounded px-3 py-2",
				children: p.description
			})]
		})
	] });
}
//#endregion
//#region resources/js/features/printing/components/ReturnBody.tsx
/**
* A sales or purchase return's line items and settlement totals.
*
* Mirrors the return PDF: no discount column (a return line carries its settled
* total) and a refund row worded by direction. Shared with the settings preview
* so the credit note on screen is the credit note that prints.
*/
function ReturnBody({ ctx, transaction: r, items }) {
	const v = visibilityOf(ctx);
	const show = (key, def = true) => v[key] ?? def;
	const isSale = String(r.type ?? "").toUpperCase() === "SALE";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
		className: "w-full border-collapse text-xs sm:text-sm mb-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
			className: "border-b-2 border-gray-800",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
					className: "py-2 pr-1 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-8",
					children: "#"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
					className: "py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500",
					children: "Product"
				}),
				show("show_item_unit") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
					className: "hidden sm:table-cell print:table-cell py-2 pr-2 text-left text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-20",
					children: "Unit"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
					className: "py-2 pr-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-16",
					children: "Qty"
				}),
				show("show_item_price") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
					className: "py-2 pr-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-20",
					children: "Price"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
					className: "py-2 text-right text-[10px] sm:text-xs font-semibold uppercase text-gray-500 w-24",
					children: "Total"
				})
			]
		}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
			className: "border-b border-gray-200 avoid-break",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1.5 sm:py-2 pr-1 text-gray-500 align-top",
					children: item.sr
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1.5 sm:py-2 pr-2 text-gray-900 align-top",
					style: { wordBreak: "break-word" },
					children: item.name
				}),
				show("show_item_unit") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "hidden sm:table-cell print:table-cell py-1.5 sm:py-2 pr-2 text-gray-600 align-top",
					children: item.unit
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1.5 sm:py-2 pr-2 text-right text-gray-900 align-top tabular-nums",
					children: item.quantity
				}),
				show("show_item_price") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1.5 sm:py-2 pr-2 text-right text-gray-900 align-top tabular-nums",
					children: formatCurrency(item.unitPrice)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1.5 sm:py-2 text-right text-gray-900 font-semibold align-top tabular-nums",
					children: formatCurrency(item.total)
				})
			]
		}, item.sr)) })]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mt-6",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("table", {
			className: "w-72 ml-auto border-collapse text-sm",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [
				show("show_subtotal") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 pr-4 text-gray-600 text-right",
					children: "Subtotal"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 text-right font-medium text-gray-900 tabular-nums",
					children: formatCurrency(r.subtotal || 0)
				})] }),
				show("show_discount") && (r.discount || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					className: "py-1 pr-4 text-gray-600 text-right",
					children: "Discount"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
					className: "py-1 text-right font-medium text-red-600 tabular-nums",
					children: ["-", formatCurrency(r.discount || 0)]
				})] }),
				show("show_grand_total") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: "border-t-2 border-gray-800",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "py-2 pr-4 text-gray-800 font-bold text-right",
						children: "Grand Total"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "py-2 text-right font-bold text-gray-900 tabular-nums",
						children: formatCurrency(r.grand_total || 0)
					})]
				}),
				show("show_amount_applied") && (r.refund_amount || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
					className: "py-1 pr-4 text-gray-600 text-right",
					children: ["Refund ", isSale ? "to Customer" : "from Supplier"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
					className: "py-1 text-right font-medium text-gray-900 tabular-nums",
					children: [formatCurrency(r.refund_amount), r.refund_method && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-gray-400 text-xs",
						children: [
							" (",
							r.refund_method,
							")"
						]
					})]
				})] })
			] })
		})
	})] });
}
//#endregion
//#region resources/js/features/printing/components/DocumentBody.tsx
/**
* The body shape for a resolved document.
*
* A sale on a thermal roll is a receipt even though its document type is still
* Sales Invoice; the paper, not a separate POS Receipt entity, decides.
*/
function variantForDocument(ctx) {
	if (ctx.document_type === "payment-receipt") return "payment";
	if (ctx.document_type === "purchase-bill") return "purchase";
	if (ctx.document_type === "sale-return" || ctx.document_type === "purchase-return") return "return";
	if (ctx.paper.kind === "roll" || ctx.layout === "thermal") return "receipt";
	return "sale";
}
/**
* The document body shared by every renderer.
*
* The print pages and the settings preview mount this one component, so a
* visibility toggle, a prepared-by line or a refund row cannot appear on one
* surface and vanish from the other. Paper and layout are already resolved by
* the server into `document`; this component only chooses the right shape for
* the document type.
*/
function DocumentBody({ document: ctx, transaction: tx, items, variant, compact = false }) {
	if (variant === "receipt") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptBody, {
		ctx,
		transaction: tx,
		items
	});
	const isRoll = ctx.paper.kind === "roll";
	const isCompact = compact || isRoll || ctx.paper.widthMm < 150;
	const isSale = variant === "sale";
	const isPurchase = variant === "purchase";
	const isReturn = variant === "return";
	const isPayment = variant === "payment";
	const isSaleReturn = isReturn && String(tx.type ?? "").toUpperCase() === "SALE";
	const fallbackTitle = isSale ? "SALE INVOICE" : isPurchase ? "PURCHASE BILL" : isReturn ? isSaleReturn ? "SALES RETURN" : "PURCHASE RETURN" : String(tx.direction ?? "in").toLowerCase() === "in" ? "PAYMENT RECEIPT" : "PAYMENT VOUCHER";
	const party = isSale ? tx.customer || {} : isPurchase ? tx.supplier || {} : tx.contact || {};
	const partyLabel = isSale ? "Customer" : isPurchase ? "Supplier" : isReturn ? isSaleReturn ? "Customer" : "Supplier" : "Party";
	const partyFallback = isSale ? tx.customer_name : isPurchase ? tx.supplier_name : isSaleReturn ? "Walk-in Customer" : void 0;
	const number = isSale ? tx.invoice_number : isPurchase ? tx.invoice_ref : isReturn ? tx.return_number : tx.reference;
	const numberLabel = isSale ? "Invoice" : isPurchase ? "Bill" : isReturn ? "Return" : "Reference";
	const date = isPayment || isSale || isPurchase ? tx.date : tx.return_date;
	const preparedBy = isPayment ? tx.collected_by?.name ?? tx.collected_by ?? tx.created_by : tx.created_by;
	const preparedByLabel = isPayment ? String(tx.direction ?? "in").toLowerCase() === "in" ? "Collected By" : "Recorded By" : "Prepared by";
	const notes = isReturn ? tx.reason_note || tx.notes || null : isPayment ? null : tx.notes;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BusinessHeader, {
			document: ctx,
			fallbackTitle,
			compact: isCompact
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentMeta, {
			document: ctx,
			partyLabel,
			partyName: party.name,
			partyPhone: party.phone,
			partyAddress: party.address,
			partyFallback,
			numberLabel,
			number,
			date,
			createdAt: tx.created_at,
			paymentStatus: isSale || isPurchase ? tx.payment_status : void 0,
			status: isReturn ? tx.status : void 0,
			preparedBy,
			preparedByLabel
		}),
		isPayment ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentBody, {
			ctx,
			transaction: tx,
			compact: isCompact
		}) : isReturn ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReturnBody, {
			ctx,
			transaction: tx,
			items
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceItemsTable, {
			items,
			document: ctx
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceTotals, {
			subtotal: tx.subtotal || 0,
			discount: tx.discount || 0,
			grandTotal: (isPurchase ? tx.total_amount ?? tx.grand_total : tx.grand_total) || 0,
			amountPaid: tx.amount_paid || 0,
			outstanding: tx.outstanding_balance || 0,
			amountTendered: tx.amount_tendered || 0,
			advance: tx.advance_amount || 0,
			change: tx.change_amount || 0,
			paymentStatus: tx.payment_status || "unknown",
			paymentMethod: tx.payment_method,
			document: ctx
		})] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(InvoiceFooter, {
			notes,
			document: ctx,
			documentNumber: isSale || isPurchase ? number : void 0
		})
	] });
}
//#endregion
export { ZoomIn as i, variantForDocument as n, ZoomOut as r, DocumentBody as t };
