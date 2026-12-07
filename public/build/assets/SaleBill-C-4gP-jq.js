import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, o as usePage } from "./index.esm-DzyjH29e.js";
import { A as MobilePageContainer, D as computeLineGrossTotal, E as computeGrandTotal, I as getDefaultSellingUnit, L as Keyboard, M as MobileStickyActions, N as MobileBottomSheet, O as computeSubtotal, S as NO_LINE_DISCOUNT, T as isLineDiscounted, _ as baseUnitName, a as QUANTITY_SHORTCUT, b as switchUnit, c as DiscountInput, d as PartyPicker, f as MobileCartList, g as useKeyboardShortcuts, h as ShortcutHint, i as PARTY_SHORTCUT, j as MobileEmptyState, k as MobileCartActions, l as TransactionSearchBar, m as QuickProductSheet, n as ConfirmClearDialog, o as ShortcutHelpDialog, p as LineDiscountEditor, r as PaymentPanel, s as TransactionSummary, t as TransactionItemRow, u as MobilePaymentDrawer, v as buildUnitChoices, w as computeLineDiscountAmount, x as roundQuantity, y as stepForChoice } from "./TransactionItemRow-lwlkrM3o.js";
import { t as ExternalLink } from "./external-link-BeGckZzO.js";
import { t as FileText } from "./file-text-CkmQ0M6N.js";
import { t as LoaderCircle } from "./loader-circle-CdtlPMRw.js";
import { t as Printer } from "./printer-SCaoHvv-.js";
import { t as RefreshCw } from "./refresh-cw-DGGw9qMI.js";
import { t as Share2 } from "./share-2-BDkinF3u.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { I as toast, S as Receipt, t as formatCurrency, x as Search } from "./app-FcS__GHb.js";
import { t as Badge } from "./badge-BfSUOZdI.js";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-DcxXwhj1.js";
import { t as usePermission } from "./PermissionGuard-C2R6psJa.js";
import { t as shareInvoice } from "./share-invoice-UuywQbJu.js";
import { i as resolveTendered, r as computeTenderSummary, t as ConfirmTransactionDialog } from "./ConfirmDialog-Cwdv5S8e.js";
//#region resources/js/features/pos/components/ReceiptDialog.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ReceiptDialog({ open, saleData, onClose, onNewSale }) {
	const [sharing, setSharing] = (0, import_react.useState)(false);
	if (!saleData) return null;
	const printReceipt = () => {
		router3.visit(`/sales/${saleData.saleId}/receipt-print`);
	};
	const shareReceipt = async () => {
		if (sharing) return;
		setSharing(true);
		try {
			await shareInvoice({
				pdfUrl: `/sales/${saleData.saleId}/receipt-pdf`,
				filename: `${saleData.invoiceNumber}.pdf`,
				message: `*Receipt ${saleData.invoiceNumber}*\n\nTotal: ${formatCurrency(saleData.grandTotal)}` + (saleData.outstanding > 0 ? `\nOutstanding: ${formatCurrency(saleData.outstanding)}` : "") + `\n\nThank you for your business.`,
				whatsappNumber: saleData.customer.whatsapp ?? null
			});
		} finally {
			setSharing(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (v) => {
			if (!v) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-md gap-0 p-0 max-h-[90vh] overflow-y-auto",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-gradient-to-r from-emerald-500/10 to-emerald-400/5 p-6 text-center border-b border-border",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "inline-flex items-center justify-center size-14 rounded-full bg-emerald-50 dark:bg-emerald-500/10 mb-3 ring-4 ring-emerald-500/10",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, { className: "size-7 text-emerald-600 dark:text-emerald-400" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-lg font-bold text-foreground",
						children: "Sale Successful"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-xs text-muted-foreground mt-1",
						children: saleData.invoiceNumber
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-muted/30 p-4 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted-foreground",
									children: "Customer"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium text-foreground",
									children: saleData.customer.name
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-t border-border pt-2 space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xs font-medium text-muted-foreground uppercase tracking-wider",
									children: "Items"
								}), saleData.items.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-muted-foreground truncate max-w-[60%]",
										children: [
											item.name,
											" ×",
											item.packagingQuantity,
											item.packagingName ? ` ${item.packagingName}` : ""
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-foreground",
										children: formatCurrency(item.total)
									})]
								}, item.id || item.productId))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-t border-border pt-2 space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Subtotal"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium",
											children: formatCurrency(saleData.subtotal)
										})]
									}),
									saleData.discount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Discount"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-medium text-red-500",
											children: ["-", formatCurrency(saleData.discount)]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-sm font-semibold pt-1 border-t border-border",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-foreground",
											children: "Grand Total"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-foreground",
											children: formatCurrency(saleData.grandTotal)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Payment Method"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Badge, {
											variant: "outline",
											className: "text-[10px] px-2 py-0 h-5 font-medium capitalize",
											children: saleData.method
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Amount Applied"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: cn("font-semibold", saleData.amountPaid >= saleData.grandTotal ? "text-emerald-600" : "text-amber-600"),
											children: formatCurrency(saleData.amountPaid)
										})]
									}),
									!!saleData.advance && saleData.advance > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Advance held"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-blue-600",
											children: formatCurrency(saleData.advance)
										})]
									}),
									!!saleData.change && saleData.change > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Change"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-emerald-600",
											children: formatCurrency(saleData.change)
										})]
									}),
									saleData.outstanding > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Outstanding"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-amber-600",
											children: formatCurrency(saleData.outstanding)
										})]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							className: "gap-1.5 h-10",
							onClick: printReceipt,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "size-4" }), " Print Receipt"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							className: "gap-1.5 h-10",
							onClick: shareReceipt,
							disabled: sharing,
							children: [sharing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "size-4" }), sharing ? "Preparing…" : "Share Invoice"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							className: "gap-1.5 h-10",
							onClick: () => {
								onClose();
								router3.visit(`/sales/${saleData.saleId}`);
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-4" }), " View Sale"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							className: "gap-1.5 h-10 shadow-sm",
							onClick: onNewSale,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "size-4" }), " New Sale"]
						})]
					})
				]
			})]
		})
	});
}
//#endregion
//#region resources/js/Pages/pos/SaleBill.tsx
var CART_KEY = "invenos-pos-cart";
var DISCOUNT_KEY = "invenos-pos-discount";
var CUSTOMER_KEY = "invenos-pos-customer";
var HELD_KEY = "invenos-pos-held";
var CHECKOUT_KEY = "invenos-pos-checkout-key";
function createCheckoutKey() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
	return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
function saveCartState(cart, discount, customer, checkoutKey) {
	try {
		sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
		sessionStorage.setItem(DISCOUNT_KEY, String(discount));
		if (customer) sessionStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));
		else sessionStorage.removeItem(CUSTOMER_KEY);
		if (checkoutKey) sessionStorage.setItem(CHECKOUT_KEY, checkoutKey);
		else sessionStorage.removeItem(CHECKOUT_KEY);
	} catch {}
}
function loadCartState() {
	try {
		const cartRaw = sessionStorage.getItem(CART_KEY);
		const discountRaw = sessionStorage.getItem(DISCOUNT_KEY);
		const customerRaw = sessionStorage.getItem(CUSTOMER_KEY);
		const checkoutKey = sessionStorage.getItem(CHECKOUT_KEY);
		if (!cartRaw) return null;
		return {
			cart: JSON.parse(cartRaw),
			discount: discountRaw ? parseFloat(discountRaw) : 0,
			customer: customerRaw ? JSON.parse(customerRaw) : null,
			checkoutKey
		};
	} catch {
		return null;
	}
}
function clearCartState() {
	sessionStorage.removeItem(CART_KEY);
	sessionStorage.removeItem(DISCOUNT_KEY);
	sessionStorage.removeItem(CUSTOMER_KEY);
	sessionStorage.removeItem(CHECKOUT_KEY);
}
function getHeldSales() {
	try {
		return JSON.parse(sessionStorage.getItem(HELD_KEY) || "[]");
	} catch {
		return [];
	}
}
function holdSaleItem(sale) {
	const held = getHeldSales();
	held.push(sale);
	try {
		sessionStorage.setItem(HELD_KEY, JSON.stringify(held));
	} catch {}
}
function receiptFromSale(sale) {
	return {
		saleId: String(sale.id),
		invoiceNumber: sale.invoice_number,
		items: sale.items.map((item) => ({
			id: String(item.id),
			productId: String(item.product_id),
			name: item.product_name,
			sellingUnitId: item.selling_unit_id ? String(item.selling_unit_id) : void 0,
			packagingName: item.unit_name || "",
			packagingQuantity: item.quantity,
			baseUnitQuantity: 1,
			baseQuantity: item.quantity,
			unitPrice: item.unit_price,
			total: item.total,
			category: item.category || ""
		})),
		subtotal: sale.subtotal,
		discount: sale.discount,
		grandTotal: sale.grand_total,
		amountPaid: sale.amount_paid,
		change: sale.change_amount,
		advance: sale.advance_amount ?? 0,
		outstanding: sale.outstanding_balance,
		paymentStatus: sale.payment_status,
		method: sale.payment_method || "cash",
		customer: {
			id: sale.customer.id ? String(sale.customer.id) : "cust-0",
			name: sale.customer.name || "Walk-in Customer",
			phone: sale.customer.phone || "",
			currentBalance: 0
		}
	};
}
function SaleBillPage() {
	const { props: inertiaProps } = usePage();
	const canOverridePrice = usePermission("products", "edit");
	const canCreditSale = usePermission("sales", "credit");
	const canCreateProduct = usePermission("products", "create");
	const canCreateContact = usePermission("contacts", "create");
	const [discountSummaryOpen, setDiscountSummaryOpen] = (0, import_react.useState)(false);
	const posSettings = (inertiaProps.companySettings || {}).pos || {};
	const initialPaymentMethod = [
		"cash",
		"card",
		"transfer",
		"easypaisa",
		"jazzcash"
	].includes(posSettings.default_payment_method) ? posSettings.default_payment_method : "cash";
	const enableHoldSales = posSettings.enable_hold_sales !== false;
	const rawProducts = inertiaProps.products || [];
	const [createdProducts, setCreatedProducts] = (0, import_react.useState)([]);
	const [createdCustomers, setCreatedCustomers] = (0, import_react.useState)([]);
	const [showQuickProduct, setShowQuickProduct] = (0, import_react.useState)(false);
	const [quickProductName, setQuickProductName] = (0, import_react.useState)("");
	const [showShortcuts, setShowShortcuts] = (0, import_react.useState)(false);
	const normalizeProduct = (0, import_react.useCallback)((p) => ({
		...p,
		id: p.id,
		sellingUnits: (p.selling_units || p.sellingUnits || []).map((u) => ({
			...u,
			id: String(u.id),
			salePrice: u.sale_price ?? u.salePrice ?? 0,
			isDefault: u.is_default ?? u.isDefault ?? false,
			unitId: String(u.unit_id ?? u.unitId ?? ""),
			purchaseCost: u.purchase_cost ?? u.purchaseCost ?? null
		})),
		stockQuantity: p.stock_quantity ?? p.stockQuantity ?? 0,
		lowStockThreshold: p.low_stock_threshold ?? p.lowStockThreshold ?? 10,
		baseUnitId: String(p.base_unit_id ?? p.baseUnitId ?? ""),
		purchaseConfig: p.purchase_units?.[0] ? {
			name: p.purchase_units[0].name || "Pack",
			cost: p.purchase_units[0].cost || 0,
			quantity: p.purchase_units[0].quantity || 1
		} : void 0
	}), []);
	const posProducts = (0, import_react.useMemo)(() => [...rawProducts.filter((p) => !p.archived_at).map(normalizeProduct), ...createdProducts], [
		rawProducts,
		createdProducts,
		normalizeProduct
	]);
	const posCustomers = (0, import_react.useMemo)(() => [...(inertiaProps.customers || []).map((customer) => ({
		id: String(customer.id),
		name: customer.name,
		phone: customer.phone || "",
		currentBalance: 0
	})), ...createdCustomers], [inertiaProps, createdCustomers]);
	function filterPOSProducts(query) {
		if (!query.trim()) return [];
		const q = query.toLowerCase();
		return posProducts.filter((p) => p.name.toLowerCase().includes(q) || (p.sku || "").toLowerCase().includes(q)).slice(0, 8);
	}
	const persistedReceipt = inertiaProps.receiptSale;
	const [cart, setCart] = (0, import_react.useState)([]);
	const [customer, setCustomer] = (0, import_react.useState)(null);
	const [discount, setDiscount] = (0, import_react.useState)(0);
	const [discountPercent, setDiscountPercent] = (0, import_react.useState)("");
	const [discountMode, setDiscountMode] = (0, import_react.useState)("flat");
	const [search, setSearch] = (0, import_react.useState)("");
	const [showResults, setShowResults] = (0, import_react.useState)(false);
	const [paymentMethod, setPaymentMethod] = (0, import_react.useState)(initialPaymentMethod);
	const [amountPaid, setAmountPaid] = (0, import_react.useState)("");
	const [tenderOutcome, setTenderOutcome] = (0, import_react.useState)("change");
	const [showReceipt, setShowReceipt] = (0, import_react.useState)(persistedReceipt !== null);
	const [receiptData, setReceiptData] = (0, import_react.useState)(persistedReceipt ? receiptFromSale(persistedReceipt) : null);
	const [showConfirm, setShowConfirm] = (0, import_react.useState)(false);
	const [showMobilePayment, setShowMobilePayment] = (0, import_react.useState)(false);
	const [showClearConfirm, setShowClearConfirm] = (0, import_react.useState)(false);
	const [checkoutKey, setCheckoutKey] = (0, import_react.useState)(null);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [showLowStockWarning, setShowLowStockWarning] = (0, import_react.useState)(false);
	const [lowStockItems, setLowStockItems] = (0, import_react.useState)("");
	const [confirmingSale, setConfirmingSale] = (0, import_react.useState)(false);
	const [priceOverrides, setPriceOverrides] = (0, import_react.useState)({});
	const [lineDiscounts, setLineDiscounts] = (0, import_react.useState)({});
	const [discountLineId, setDiscountLineId] = (0, import_react.useState)(null);
	const [editingPrice, setEditingPrice] = (0, import_react.useState)(null);
	const [editValue, setEditValue] = (0, import_react.useState)("");
	const editInputRef = (0, import_react.useRef)(null);
	const restoredRef = (0, import_react.useRef)(false);
	const searchBarRef = (0, import_react.useRef)(null);
	(0, import_react.useRef)(null);
	const checkoutAttemptedRef = (0, import_react.useRef)(false);
	const checkoutSignatureRef = (0, import_react.useRef)("");
	const partyPickerRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (restoredRef.current) return;
		restoredRef.current = true;
		if (persistedReceipt) {
			clearCartState();
			return;
		}
		const saved = loadCartState();
		if (saved && saved.cart.length > 0) {
			setCart(saved.cart);
			setDiscount(saved.discount);
			if (saved.customer) setCustomer(saved.customer);
			if (saved.checkoutKey) {
				setCheckoutKey(saved.checkoutKey);
				checkoutAttemptedRef.current = true;
			}
		}
	}, []);
	(0, import_react.useEffect)(() => {
		saveCartState(cart, discount, customer, checkoutKey);
	}, [
		cart,
		discount,
		customer,
		checkoutKey
	]);
	(0, import_react.useEffect)(() => {
		if (cart.length === 0) return;
		const handler = (e) => {
			e.preventDefault();
			e.returnValue = "";
		};
		window.addEventListener("beforeunload", handler);
		return () => window.removeEventListener("beforeunload", handler);
	}, [cart.length]);
	(0, import_react.useEffect)(() => {
		if (editingPrice) editInputRef.current?.focus();
	}, [editingPrice]);
	const computedCart = (0, import_react.useMemo)(() => cart.map((item) => {
		const price = priceOverrides[item.productId] ?? item.unitPrice;
		const lineDiscount = lineDiscounts[item.productId] ?? NO_LINE_DISCOUNT;
		const grossTotal = computeLineGrossTotal(item.packagingQuantity, price);
		const discountAmount = computeLineDiscountAmount(grossTotal, lineDiscount);
		return {
			...item,
			unitPrice: price,
			discountPct: lineDiscount.mode === "pct" ? lineDiscount.value : 0,
			discountAmount: lineDiscount.mode === "flat" ? lineDiscount.value : 0,
			total: Math.max(0, grossTotal - discountAmount),
			grossTotal
		};
	}), [
		cart,
		priceOverrides,
		lineDiscounts
	]);
	const subtotal = (0, import_react.useMemo)(() => computeSubtotal(computedCart.map((i) => i.total)), [computedCart]);
	const checkoutIntentSignature = (0, import_react.useMemo)(() => JSON.stringify({
		items: computedCart.map((item) => ({
			productId: item.productId,
			sellingUnitId: item.sellingUnitId,
			packagingQuantity: item.packagingQuantity,
			baseUnitQuantity: item.baseUnitQuantity,
			unitPrice: item.unitPrice,
			total: item.total,
			discountPct: item.discountPct || 0,
			discountAmount: item.discountAmount || 0
		})),
		discount,
		customerId: customer?.id ?? null,
		customerName: customer?.name ?? null,
		amountPaid,
		paymentMethod,
		tenderOutcome
	}), [
		computedCart,
		discount,
		customer,
		amountPaid,
		paymentMethod,
		tenderOutcome
	]);
	(0, import_react.useEffect)(() => {
		if (checkoutSignatureRef.current !== "" && checkoutSignatureRef.current !== checkoutIntentSignature) {
			if (checkoutAttemptedRef.current) {
				setCheckoutKey(null);
				checkoutAttemptedRef.current = false;
			}
		}
		checkoutSignatureRef.current = checkoutIntentSignature;
	}, [checkoutIntentSignature]);
	const grandTotal = (0, import_react.useMemo)(() => computeGrandTotal(subtotal, discount), [subtotal, discount]);
	const sessionCount = (0, import_react.useMemo)(() => posProducts.length + 1, [posProducts]);
	const searchResults = (0, import_react.useMemo)(() => {
		if (!search.trim()) return [];
		return filterPOSProducts(search).slice(0, 8);
	}, [search]);
	const addToCart = (0, import_react.useCallback)((product) => {
		const defaultSU = getDefaultSellingUnit(product);
		if (!defaultSU) return;
		setCart((prev) => {
			if (prev.find((c) => c.productId === product.id)) return prev.map((c) => c.productId === product.id ? {
				...c,
				packagingQuantity: c.packagingQuantity + 1,
				baseQuantity: (c.packagingQuantity + 1) * defaultSU.quantity,
				total: (c.packagingQuantity + 1) * c.unitPrice
			} : c);
			return [...prev, {
				id: `ci-${Date.now()}`,
				productId: product.id,
				name: product.name,
				sellingUnitId: defaultSU.id,
				packagingName: defaultSU.name,
				packagingQuantity: 1,
				baseUnitQuantity: defaultSU.quantity,
				baseQuantity: defaultSU.quantity,
				unitPrice: defaultSU.salePrice,
				total: defaultSU.salePrice,
				category: product.category
			}];
		});
		setSearch("");
		setShowResults(false);
		searchBarRef.current?.focus();
	}, []);
	const updateQuantity = (0, import_react.useCallback)((productId, delta) => {
		setCart((prev) => prev.map((c) => {
			if (c.productId !== productId) return c;
			const n = roundQuantity(c.packagingQuantity + delta);
			if (n <= 0) return null;
			return {
				...c,
				packagingQuantity: n,
				baseQuantity: n * c.baseUnitQuantity,
				total: n * c.unitPrice
			};
		}).filter(Boolean));
	}, []);
	/**
	* The unit options for a line, built the same way for every screen.
	*
	* The selling units are the real choices; the base unit and the
	* measurement options (grams, kilograms) are added when they add
	* something the selling units do not already cover.
	*/
	const getUnitChoices = (0, import_react.useCallback)((productId) => {
		const product = posProducts.find((p) => String(p.id) === String(productId));
		if (!product) return [];
		const sellingUnits = (product.sellingUnits ?? []).map((su) => ({
			id: String(su.id),
			label: su.name,
			factor: Number(su.quantity) > 0 ? Number(su.quantity) : 1,
			price: Number(su.salePrice) || 0
		}));
		const baseId = String(product.baseUnitId || "piece");
		const defaultSU = getDefaultSellingUnit(product);
		return buildUnitChoices({
			primary: sellingUnits,
			baseUnitId: baseId,
			baseUnitName: baseUnitName(baseId),
			defaultUnit: defaultSU ? {
				price: Number(defaultSU.salePrice) || 0,
				quantity: Number(defaultSU.quantity) || 1
			} : void 0
		});
	}, [posProducts]);
	/**
	* Switch a line to a different unit, keeping the amount of product
	* constant.
	*
	* 2 packs of 10 kg must become 20 000 grams, not 2 grams. The conversion
	* factor is what one unit holds, so it is used for the arithmetic and the
	* price is recomputed for the new unit.
	*/
	const handleChangeUnit = (0, import_react.useCallback)((productId, unitId) => {
		const choice = getUnitChoices(productId).find((c) => c.id === unitId);
		if (!choice) return;
		setCart((prev) => prev.map((c) => {
			if (c.productId !== productId) return c;
			const next = switchUnit({
				quantity: c.packagingQuantity,
				factor: c.baseUnitQuantity,
				price: c.unitPrice
			}, choice);
			return {
				...c,
				sellingUnitId: next.unitId,
				packagingName: next.label,
				baseUnitQuantity: next.factor,
				packagingQuantity: next.quantity,
				baseQuantity: next.quantity * next.factor,
				unitPrice: next.price,
				total: next.quantity * next.price
			};
		}));
		setPriceOverrides((prev) => {
			const r = { ...prev };
			delete r[productId];
			return r;
		});
	}, [getUnitChoices]);
	const handleRemoveItem = (0, import_react.useCallback)((productId) => {
		const item = cart.find((c) => c.productId === productId);
		setCart((prev) => prev.filter((c) => c.productId !== productId));
		setPriceOverrides((prev) => {
			const r = { ...prev };
			delete r[productId];
			return r;
		});
		setLineDiscounts((prev) => {
			const r = { ...prev };
			delete r[productId];
			return r;
		});
		if (item) toast(`${item.name} removed`, {
			action: {
				label: "Undo",
				onClick: () => setCart((prev) => {
					const idx = cart.findIndex((c) => c.productId === productId);
					const copy = [...prev];
					if (idx >= 0 && idx <= copy.length) copy.splice(idx, 0, item);
					else copy.push(item);
					return copy;
				})
			},
			duration: 4e3
		});
	}, [cart]);
	const startEditPrice = (0, import_react.useCallback)((productId, currentPrice) => {
		setEditingPrice(productId);
		setEditValue(String(priceOverrides[productId] ?? currentPrice));
	}, [priceOverrides]);
	const commitPrice = (0, import_react.useCallback)(() => {
		if (editingPrice) {
			const val = parseFloat(editValue);
			if (!isNaN(val) && val > 0) setPriceOverrides((prev) => ({
				...prev,
				[editingPrice]: val
			}));
		}
		setEditingPrice(null);
		setEditValue("");
	}, [editingPrice, editValue]);
	const handleEditKeyDown = (e) => {
		if (e.key === "Enter") commitPrice();
		if (e.key === "Escape") {
			setEditingPrice(null);
			setEditValue("");
		}
	};
	const handleQuickPay = (0, import_react.useCallback)((type) => {
		if (type === "full") setAmountPaid(String(grandTotal));
		else if (type === "half") setAmountPaid(String(Math.ceil(grandTotal / 2)));
		else setAmountPaid("0");
	}, [grandTotal]);
	const resetSale = (0, import_react.useCallback)(() => {
		setCart([]);
		setDiscount(0);
		setDiscountPercent("");
		setCustomer(null);
		setPriceOverrides({});
		setLineDiscounts({});
		setAmountPaid("");
		setTenderOutcome("change");
		setCheckoutKey(null);
		setShowMobilePayment(false);
		checkoutAttemptedRef.current = false;
		clearCartState();
		setTimeout(() => searchBarRef.current?.focus(), 100);
	}, []);
	const handleHoldSale = (0, import_react.useCallback)(() => {
		if (cart.length === 0) return;
		holdSaleItem({
			id: `held-${Date.now()}`,
			customer,
			items: [...cart],
			discount,
			subtotal,
			grandTotal,
			heldAt: (/* @__PURE__ */ new Date()).toLocaleString()
		});
		resetSale();
		toast.success("Sale held — you can resume it from POS");
	}, [
		cart,
		customer,
		discount,
		subtotal,
		grandTotal,
		resetSale
	]);
	const handleRecordSale = (0, import_react.useCallback)(() => {
		if (cart.length === 0) return;
		const lowStock = cart.filter((item) => {
			const product = posProducts.find((p) => String(p.id) === String(item.productId));
			if (product?.track_inventory === false) return false;
			const baseQty = item.packagingQuantity * item.baseUnitQuantity;
			return (product?.stockQuantity ?? 0) < baseQty;
		});
		if (lowStock.length > 0) {
			const msg = lowStock.map((item) => {
				const product = posProducts.find((p) => String(p.id) === String(item.productId));
				return `${item.name}: ${item.packagingQuantity} ${item.packagingName} requested, ${product?.stockQuantity ?? 0} in stock`;
			}).join("\n");
			setLowStockItems(msg);
			setShowLowStockWarning(true);
			return;
		}
		doSubmitSale(false);
	}, [
		cart,
		posProducts,
		doSubmitSale
	]);
	function doSubmitSale(bypassStockCheck) {
		if (submitting) return;
		if (discount > subtotal) {
			toast.error("Discount cannot be greater than the subtotal.");
			return;
		}
		const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
		const paid = resolveTendered(amountPaid, grandTotal);
		const tender = computeTenderSummary(paid, grandTotal, tenderOutcome);
		if (grandTotal > 0 && tender.applied <= 0 && !canCreditSale) {
			toast.error("You are not allowed to record a fully credit sale.");
			return;
		}
		if (tender.outstanding > 0 && !customer) {
			toast.error("Select a customer before leaving a balance.");
			return;
		}
		if (tender.advance > 0 && !customer) {
			toast.error("Select a customer to hold the excess as an advance.");
			return;
		}
		const paymentStatus = tender.outstanding <= 0 ? "paid" : tender.applied > 0 ? "partial" : "unpaid";
		const key = checkoutKey ?? createCheckoutKey();
		if (!checkoutKey) setCheckoutKey(key);
		checkoutAttemptedRef.current = true;
		setSubmitting(true);
		router3.post("/sales", {
			checkout_idempotency_key: key,
			items: computedCart.map((i) => ({
				product_id: i.productId,
				quantity: i.packagingQuantity,
				packaging_quantity: i.packagingQuantity,
				packaging_name: i.packagingName,
				selling_unit_id: i.sellingUnitId && !String(i.sellingUnitId).startsWith("__custom_") ? Number(i.sellingUnitId) : null,
				custom_unit_id: String(i.sellingUnitId || "").startsWith("__custom_") ? String(i.sellingUnitId) : null,
				base_unit_quantity: i.baseUnitQuantity,
				unit_price: i.unitPrice,
				total: i.total,
				discount_pct: i.discountPct || 0,
				discount_amount: i.discountAmount || 0,
				manual_price_override: priceOverrides[i.productId] !== void 0
			})),
			customer_id: customer ? Number(customer.id) : null,
			discount,
			amount_tendered: paid,
			amount_paid: paid,
			excess_as_advance: tenderOutcome === "advance",
			payment_method: paymentMethod,
			payment_status: paymentStatus,
			source: "pos",
			date: today,
			bypass_stock_check: bypassStockCheck,
			with_sale: true
		}, {
			onSuccess: (page) => {
				const sale = page?.props?.receiptSale;
				if (sale) {
					setReceiptData(receiptFromSale(sale));
					setShowReceipt(true);
					resetSale();
					return;
				}
				toast.error("Sale saved, but the receipt could not be loaded.");
				resetSale();
			},
			onError: (errs) => {
				const first = Object.values(errs)[0];
				toast.error(String(first || "Sale failed"));
			},
			onFinish: () => setSubmitting(false)
		});
	}
	const handleNewSale = (0, import_react.useCallback)(() => {
		setShowReceipt(false);
		setReceiptData(null);
		resetSale();
	}, [resetSale]);
	useKeyboardShortcuts({
		onConfirm: () => {
			if (cart.length > 0) setShowConfirm(true);
		},
		onFocusSearch: () => searchBarRef.current?.focus(),
		onFocusParty: () => {
			(partyPickerRef.current?.querySelector("button"))?.click();
		},
		onFocusQuantity: () => {
			const first = cart[0];
			if (!first) return;
			const choices = getUnitChoices(first.productId);
			const choice = choices.find((c) => c.id === first.sellingUnitId) ?? choices[0];
			toast.info(choice ? `Quantity is ${first.packagingQuantity} ${choice.label}. Use the + and − buttons to change it.` : "Add a product first.");
		},
		onFocusPayment: () => {
			if (typeof window !== "undefined" && window.innerWidth < 640) setShowMobilePayment(true);
			else setShowConfirm(true);
		}
	});
	const desktopLines = computedCart.map((item) => {
		const product = posProducts.find((p) => String(p.id) === String(item.productId));
		const choices = getUnitChoices(item.productId);
		const choice = choices.find((c) => c.id === item.sellingUnitId) ?? choices[0];
		return {
			id: item.id,
			productId: item.productId,
			name: item.name,
			detail: product?.sku,
			units: choices.map((c) => ({
				id: c.id,
				label: c.label
			})),
			unitId: item.sellingUnitId || "",
			quantity: item.packagingQuantity,
			step: choice ? stepForChoice(choice) : 1,
			unitPrice: item.unitPrice,
			total: item.total,
			discount: lineDiscounts[item.productId] ?? NO_LINE_DISCOUNT
		};
	});
	const discountLine = discountLineId ? computedCart.find((c) => c.id === discountLineId) ?? null : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "h-full flex flex-col overflow-hidden",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-4 py-3 border-b border-border bg-card shrink-0 sm:px-5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex min-w-0 items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hidden items-center justify-center size-10 rounded-xl bg-primary/10 text-primary sm:flex",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "size-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "text-lg font-bold text-foreground leading-tight",
									children: "Create Sale"
								}), cart.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold",
									children: [
										cart.length,
										" item",
										cart.length > 1 ? "s" : ""
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-muted-foreground",
								children: [
									(/* @__PURE__ */ new Date()).toLocaleDateString("en-PK", {
										weekday: "short",
										day: "numeric",
										month: "short",
										year: "numeric"
									}),
									" ",
									"·",
									" ",
									(/* @__PURE__ */ new Date()).toLocaleTimeString("en-PK", {
										hour: "2-digit",
										minute: "2-digit"
									})
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "hidden text-xs text-muted-foreground sm:inline",
								children: ["Session #", sessionCount]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setShowShortcuts(true),
								title: "Keyboard shortcuts",
								"aria-label": "Keyboard shortcuts",
								className: "flex items-center justify-center size-7 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Keyboard, { className: "size-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								ref: partyPickerRef,
								className: "w-56",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartyPicker, {
									role: "customer",
									value: customer,
									parties: posCustomers,
									onChange: setCustomer,
									onCreated: (created) => {
										setCreatedCustomers((prev) => prev.some((c) => c.id === created.id) ? prev : [...prev, created]);
									},
									canCreate: canCreateContact,
									placeholder: "Walk-in customer",
									allowWalkIn: true,
									walkInLabel: "Walk-in Customer"
								})
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TransactionSearchBar, {
				ref: searchBarRef,
				search,
				onSearchChange: setSearch,
				showResults,
				onShowResultsChange: setShowResults,
				results: searchResults,
				onAddProduct: (product) => {
					const fullProduct = posProducts.find((p) => String(p.id) === String(product.id));
					if (fullProduct) addToCart(fullProduct);
				},
				placeholder: "Search product by name, SKU, or barcode... (Enter to add)",
				onCreateProduct: canCreateProduct ? (query) => {
					setQuickProductName(query);
					setShowQuickProduct(true);
				} : void 0
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hidden sm:flex sm:flex-col sm:flex-1 sm:min-h-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto px-5 py-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-border overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full",
							style: { tableLayout: "fixed" },
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-border bg-muted/40",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-8",
										children: "#"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-[32%]",
										children: "Product"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-28",
										children: "Unit"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-24 text-center",
										children: "Qty"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-24 text-right",
										children: "Price"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-20 text-right",
										children: "Disc%"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-28 text-right",
										children: "Total"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { className: "w-8" })
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: cart.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								colSpan: 8,
								className: "text-center py-16 text-sm text-muted-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "size-10 text-muted-foreground/20 mx-auto mb-3" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-medium text-foreground",
										children: "No items yet"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs mt-1",
										children: "Search for a product above to add it to the bill"
									})
								]
							}) }) : desktopLines.map((line, idx) => {
								line.productId;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TransactionItemRow, {
									line,
									index: idx,
									onQuantityChange: (delta) => updateQuantity(line.productId, delta),
									onQuantityInput: (value) => {
										const item = cart.find((c) => c.productId === line.productId);
										if (!item) return;
										updateQuantity(line.productId, value - item.packagingQuantity);
									},
									onUnitChange: (unitId) => handleChangeUnit(line.productId, unitId),
									onPriceClick: canOverridePrice ? () => startEditPrice(line.productId, line.unitPrice) : void 0,
									onDiscountClick: () => setDiscountLineId(line.id),
									onRemove: () => handleRemoveItem(line.productId),
									canEditPrice: canOverridePrice
								}, line.id);
							}) })]
						}), editingPrice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-muted-foreground",
									children: ["Price for ", cart.find((c) => c.productId === editingPrice)?.name]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs text-muted-foreground",
									children: "Rs."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									ref: editInputRef,
									type: "number",
									value: editValue,
									onChange: (e) => setEditValue(e.target.value),
									onBlur: commitPrice,
									onKeyDown: handleEditKeyDown,
									"aria-label": "Edit unit price",
									className: "w-24 h-8 px-2 rounded border border-primary bg-background text-sm font-semibold text-right outline-none tabular-nums",
									autoFocus: true
								})
							]
						})]
					}), cart.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TransactionSummary, {
						subtotal,
						discount,
						discountPercent,
						discountMode,
						grandTotal,
						onDiscountChange: setDiscount,
						onPercentChange: setDiscountPercent,
						onDiscountModeChange: setDiscountMode
					})]
				})
			}),
			" ",
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 min-h-0 overflow-y-auto sm:hidden",
				style: { paddingBottom: "var(--kb-inset)" },
				children: [cart.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileEmptyState, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {}),
					title: "No items yet",
					description: "Search by name, SKU or barcode to add a product."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobilePageContainer, {
					className: "space-y-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileCartList, {
						items: cart.map((c) => {
							const choices = getUnitChoices(c.productId);
							choices.find((ch) => ch.id === c.sellingUnitId) ?? choices[0];
							return {
								id: c.id || c.productId,
								productId: c.productId,
								productName: c.name,
								packName: c.packagingName,
								quantity: c.packagingQuantity,
								unitCost: c.unitPrice,
								totalCost: c.total,
								sellingUnits: choices.map((ch) => ({
									id: ch.id,
									name: ch.label
								})),
								selectedUnitId: c.sellingUnitId,
								unitQty: c.baseUnitQuantity,
								discount: lineDiscounts[c.productId] ?? NO_LINE_DISCOUNT
							};
						}),
						costLabel: "Price",
						getStep: (item) => {
							const choice = (item.sellingUnits ?? []).find((u) => u.id === item.selectedUnitId);
							return choice ? stepForChoice({
								...choice,
								factor: item.unitQty ?? 1,
								price: 0
							}) : 1;
						},
						onUpdateQty: (id, delta) => {
							const item = cart.find((c) => (c.id || c.productId) === id);
							if (item) updateQuantity(item.productId, delta);
						},
						onRemove: (id) => {
							setCart((prev) => prev.filter((c) => (c.id || c.productId) !== id));
						},
						onChangeUnit: (id, unitId) => handleChangeUnit(id, unitId),
						onPriceChange: canOverridePrice ? (productId, newPrice) => {
							setPriceOverrides((prev) => ({
								...prev,
								[productId]: newPrice
							}));
							setCart((prev) => prev.map((c) => c.productId === productId ? {
								...c,
								unitPrice: newPrice,
								total: (c.packagingQuantity || 1) * newPrice
							} : c));
						} : void 0,
						onDiscountChange: (id, discount) => {
							const item = cart.find((c) => (c.id || c.productId) === id);
							if (!item) return;
							setLineDiscounts((prev) => {
								const r = { ...prev };
								if (isLineDiscounted(discount)) r[item.productId] = discount;
								else delete r[item.productId];
								return r;
							});
						}
					})
				})]
			}),
			cart.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(MobileStickyActions, {
				standalone: true,
				hidden: showMobilePayment,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileCartActions, {
						discount,
						onDiscount: () => setDiscountSummaryOpen(true),
						onHold: enableHoldSales ? handleHoldSale : void 0,
						onClear: () => setShowClearConfirm(true)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-right shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[10px] text-muted-foreground leading-tight",
							children: "Total"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-base font-bold tabular-nums leading-tight",
							children: formatCurrency(grandTotal)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "touch",
						className: "shrink-0",
						onClick: () => setShowMobilePayment(true),
						children: ["Pay", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutHint, {
							keys: "F9",
							className: "border-primary-foreground/30 bg-primary-foreground/20 text-primary-foreground"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileBottomSheet, {
				open: discountSummaryOpen,
				onOpenChange: setDiscountSummaryOpen,
				title: "Cart discount",
				description: `Subtotal ${formatCurrency(subtotal)}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DiscountInput, {
							variant: "sheet",
							subtotal,
							discount,
							discountPercent,
							mode: discountMode,
							onModeChange: setDiscountMode,
							onDiscountChange: setDiscount,
							onPercentChange: setDiscountPercent
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-muted-foreground",
								children: "New total"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold tabular-nums",
								children: formatCurrency(grandTotal)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "touch",
							className: "w-full",
							onClick: () => setDiscountSummaryOpen(false),
							children: "Done"
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hidden sm:block sm:shrink-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentPanel, {
					paymentMethod,
					onMethodChange: setPaymentMethod,
					amountPaid,
					onAmountChange: setAmountPaid,
					grandTotal,
					cartEmpty: cart.length === 0,
					onHold: handleHoldSale,
					onClear: () => cart.length > 0 ? setShowClearConfirm(true) : resetSale(),
					onRecord: () => setShowConfirm(true),
					onQuickPay: handleQuickPay,
					canCredit: canCreditSale,
					documentLabel: "Sale",
					showHold: enableHoldSales,
					processing: submitting,
					tenderOutcome,
					onTenderOutcomeChange: setTenderOutcome,
					canHoldAdvance: !!customer
				})
			}),
			" ",
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReceiptDialog, {
				open: showReceipt,
				saleData: receiptData,
				onClose: () => setShowReceipt(false),
				onNewSale: handleNewSale
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmTransactionDialog, {
				open: showConfirm,
				onOpenChange: setShowConfirm,
				itemCount: cart.length,
				items: computedCart.map((c) => ({
					name: c.name,
					qty: c.packagingQuantity,
					cost: c.unitPrice,
					total: c.total,
					unitName: c.packagingName
				})),
				subtotal,
				discount,
				grandTotal,
				amountPaid,
				partyName: customer?.name ?? null,
				showParty: !!customer,
				paymentMethod,
				documentLabel: "Sale",
				partyLabel: "Customer",
				tenderOutcome,
				onConfirm: handleRecordSale,
				processing: submitting
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmClearDialog, {
				open: showClearConfirm,
				onOpenChange: setShowClearConfirm,
				itemCount: cart.length,
				onConfirm: () => {
					resetSale();
					toast.success("Cart cleared");
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: showLowStockWarning,
				onOpenChange: setShowLowStockWarning,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-md gap-0 p-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, {
						className: "p-5 pb-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
							className: "text-base",
							children: "⚠️ Insufficient Stock"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: "The following items have insufficient stock:"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
									className: "text-xs whitespace-pre-wrap font-sans text-amber-800 dark:text-amber-300",
									children: lowStockItems
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Stock will go negative for these items. Do you want to proceed?"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									onClick: () => setShowLowStockWarning(false),
									className: "flex-1",
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									onClick: () => {
										setShowLowStockWarning(false);
										doSubmitSale(true);
									},
									className: "flex-1 gap-1.5",
									children: "Proceed with Sale"
								})]
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobilePaymentDrawer, {
				open: showMobilePayment,
				onClose: () => setShowMobilePayment(false),
				onConfirm: handleRecordSale,
				grandTotal,
				amountPaid,
				onAmountChange: setAmountPaid,
				paymentMethod,
				onMethodChange: setPaymentMethod,
				paymentMethods: [
					{
						value: "cash",
						label: "Cash"
					},
					{
						value: "card",
						label: "Card"
					},
					{
						value: "transfer",
						label: "Transfer"
					},
					{
						value: "easypaisa",
						label: "Easypaisa"
					},
					{
						value: "jazzcash",
						label: "JazzCash"
					}
				],
				partySelected: !!customer,
				canCredit: canCreditSale,
				documentLabel: "Sale",
				processing: submitting,
				tenderOutcome,
				onTenderOutcomeChange: setTenderOutcome,
				canHoldAdvance: !!customer,
				parties: posCustomers,
				onPartySelect: setCustomer,
				onPartyCreated: (created) => {
					setCreatedCustomers((prev) => prev.some((c) => c.id === created.id) ? prev : [...prev, created]);
				},
				canCreateParty: canCreateContact,
				partyRole: "customer",
				partyLabel: "Customer"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuickProductSheet, {
				open: showQuickProduct,
				onOpenChange: setShowQuickProduct,
				unitLabel: "Piece",
				priceLabel: "Selling price",
				priceKind: "sale",
				initialName: quickProductName,
				onCreated: (created) => {
					const product = normalizeProduct(created);
					setCreatedProducts((prev) => prev.some((p) => String(p.id) === String(product.id)) ? prev : [...prev, product]);
					addToCart(product);
					setSearch("");
					setShowResults(false);
				}
			}),
			discountLine && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LineDiscountEditor, {
				open: discountLineId !== null,
				onOpenChange: (open) => {
					if (!open) setDiscountLineId(null);
				},
				productName: discountLine.name,
				lineTotal: discountLine.grossTotal,
				discount: lineDiscounts[discountLine.productId] ?? NO_LINE_DISCOUNT,
				onApply: (discount) => {
					setLineDiscounts((prev) => {
						const r = { ...prev };
						if (isLineDiscounted(discount)) r[discountLine.productId] = discount;
						else delete r[discountLine.productId];
						return r;
					});
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutHelpDialog, {
				open: showShortcuts,
				onOpenChange: setShowShortcuts,
				documentLabel: "sale",
				extra: [PARTY_SHORTCUT, QUANTITY_SHORTCUT]
			})
		]
	});
}
function Th({ children, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
		className: cn("px-3 py-2.5 text-left text-[11px] font-semibold text-muted-foreground uppercase tracking-wider", className),
		children
	});
}
//#endregion
export { SaleBillPage as default };
