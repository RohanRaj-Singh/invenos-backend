import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, o as usePage } from "./index.esm-DzyjH29e.js";
import { t as ArrowRight } from "./arrow-right-BaJB_osx.js";
import { t as CircleCheck } from "./circle-check-DoVrqruV.js";
import { A as MobilePageContainer, C as computeDiscountedLineTotal, F as calculateSellingUnitCost, L as Keyboard, M as MobileStickyActions, N as MobileBottomSheet, P as calculateMargin, S as NO_LINE_DISCOUNT, T as isLineDiscounted, _ as baseUnitName, a as QUANTITY_SHORTCUT, b as switchUnit, c as DiscountInput, d as PartyPicker, f as MobileCartList, g as useKeyboardShortcuts, h as ShortcutHint, i as PARTY_SHORTCUT, j as MobileEmptyState, k as MobileCartActions, l as TransactionSearchBar, m as QuickProductSheet, n as ConfirmClearDialog, o as ShortcutHelpDialog, p as LineDiscountEditor, r as PaymentPanel, s as TransactionSummary, t as TransactionItemRow, u as MobilePaymentDrawer, v as buildUnitChoices, x as roundQuantity, y as stepForChoice } from "./TransactionItemRow-lwlkrM3o.js";
import { t as Printer } from "./printer-SCaoHvv-.js";
import { t as Store } from "./store-BIRNZhQW.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { A as ChevronDown, C as Plus, I as toast, k as ChevronRight, t as formatCurrency, x as Search } from "./app-FcS__GHb.js";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-DcxXwhj1.js";
import { r as getUnit } from "./units-DXjklXY_.js";
import { t as usePermission } from "./PermissionGuard-C2R6psJa.js";
import { i as resolveTendered, r as computeTenderSummary, t as ConfirmTransactionDialog } from "./ConfirmDialog-Cwdv5S8e.js";
//#region resources/js/Pages/purchases/PurchaseBill.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function createCheckoutKey() {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
	return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}
var CART_KEY = "invenos-purchase-cart";
var CART_META_KEY = "invenos-purchase-meta";
function saveCartState(cart, meta) {
	try {
		sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
		sessionStorage.setItem(CART_META_KEY, JSON.stringify(meta));
	} catch {}
}
function loadCartState() {
	try {
		const cartRaw = sessionStorage.getItem(CART_KEY);
		const metaRaw = sessionStorage.getItem(CART_META_KEY);
		if (!cartRaw) return null;
		return {
			cart: JSON.parse(cartRaw),
			meta: metaRaw ? JSON.parse(metaRaw) : null
		};
	} catch {
		return null;
	}
}
function clearCartState() {
	sessionStorage.removeItem(CART_KEY);
	sessionStorage.removeItem(CART_META_KEY);
}
function PurchaseBillPage() {
	const [supplier, setSupplier] = (0, import_react.useState)(null);
	const [cart, setCart] = (0, import_react.useState)([]);
	const [search, setSearch] = (0, import_react.useState)("");
	const [showResults, setShowResults] = (0, import_react.useState)(false);
	const [date, setDate] = (0, import_react.useState)(() => (/* @__PURE__ */ new Date()).toISOString().split("T")[0]);
	const [amountPaid, setAmountPaid] = (0, import_react.useState)("");
	const [paymentMethod, setPaymentMethod] = (0, import_react.useState)("cash");
	const [showConfirm, setShowConfirm] = (0, import_react.useState)(false);
	const [showMobilePayment, setShowMobilePayment] = (0, import_react.useState)(false);
	const [showReceipt, setShowReceipt] = (0, import_react.useState)(false);
	const [showClearConfirm, setShowClearConfirm] = (0, import_react.useState)(false);
	const [receiptId, setReceiptId] = (0, import_react.useState)("");
	const [receiptTotal, setReceiptTotal] = (0, import_react.useState)(0);
	const [receiptCount, setReceiptCount] = (0, import_react.useState)(0);
	const [checkoutKey, setCheckoutKey] = (0, import_react.useState)(null);
	const [discount, setDiscount] = (0, import_react.useState)(0);
	const [discountPercent, setDiscountPercent] = (0, import_react.useState)("");
	const [discountSummaryOpen, setDiscountSummaryOpen] = (0, import_react.useState)(false);
	const [discountMode, setDiscountMode] = (0, import_react.useState)("flat");
	const [costOverrides, setCostOverrides] = (0, import_react.useState)({});
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [editingCost, setEditingCost] = (0, import_react.useState)(null);
	const [editingProductId, setEditingProductId] = (0, import_react.useState)(null);
	const [editValue, setEditValue] = (0, import_react.useState)("");
	const [expandedItems, setExpandedItems] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const editInputRef = (0, import_react.useRef)(null);
	const searchBarRef = (0, import_react.useRef)(null);
	const partyPickerRef = (0, import_react.useRef)(null);
	const { props: inertiaProps } = usePage();
	const rawProducts = inertiaProps.products || [];
	const [createdSupplierList, setCreatedSupplierList] = (0, import_react.useState)([]);
	const [createdProducts, setCreatedProducts] = (0, import_react.useState)([]);
	const [showQuickProduct, setShowQuickProduct] = (0, import_react.useState)(false);
	const [quickProductName, setQuickProductName] = (0, import_react.useState)("");
	const [showShortcuts, setShowShortcuts] = (0, import_react.useState)(false);
	const canCreateContact = usePermission("contacts", "create");
	const canCreateProduct = usePermission("products", "create");
	const normalizePurchaseProduct = (0, import_react.useCallback)((p) => ({
		...p,
		id: p.id,
		name: p.name,
		sku: p.sku,
		barcode: p.barcode,
		category: p.category || p.category_id,
		baseUnitId: String(p.base_unit_id || p.baseUnitId || "piece"),
		baseUnit: p.base_unit_id,
		stockQuantity: p.stock_quantity ?? p.stockQuantity ?? 0,
		lowStockThreshold: p.low_stock_threshold ?? p.lowStockThreshold ?? 10,
		trackInventory: p.track_inventory !== false,
		sellingUnits: (p.selling_units || p.sellingUnits || []).map((u) => ({
			...u,
			id: u.id,
			name: u.name,
			quantity: u.quantity || 1,
			salePrice: u.sale_price ?? u.salePrice ?? 0,
			isDefault: u.is_default ?? u.isDefault ?? false,
			unitId: String(u.unit_id ?? u.unitId ?? ""),
			purchaseCost: u.purchase_cost ?? u.purchaseCost ?? null
		})),
		purchaseConfig: {
			name: p.selling_units?.[0]?.name || p.sellingUnits?.[0]?.name || "Pack",
			quantity: p.selling_units?.[0]?.quantity || p.sellingUnits?.[0]?.quantity || 1,
			cost: p.default_purchase_cost ?? p.purchaseCost ?? p.last_purchase_cost ?? 0
		}
	}), []);
	const products = (0, import_react.useMemo)(() => [...rawProducts.filter((p) => !p.archived_at).map(normalizePurchaseProduct), ...createdProducts], [
		rawProducts,
		createdProducts,
		normalizePurchaseProduct
	]);
	const suppliers = (0, import_react.useMemo)(() => [...(inertiaProps.suppliers || []).map((s) => ({
		id: String(s.id),
		name: s.name,
		phone: s.phone || "",
		currentBalance: s.current_balance ?? s.opening_balance ?? 0
	})), ...createdSupplierList], [inertiaProps, createdSupplierList]);
	const filteredProducts = (0, import_react.useMemo)(() => {
		if (!search.trim()) return [];
		const q = search.toLowerCase();
		return products.filter((p) => (p.name || "").toLowerCase().includes(q) || (p.sku || "").toLowerCase().includes(q) || ((p.category?.name || p.category || "") + "").toLowerCase().includes(q)).slice(0, 8);
	}, [search, products]);
	const effectiveCost = (0, import_react.useCallback)((item) => costOverrides[item.productId] ?? item.unitCost, [costOverrides]);
	const [lineDiscounts, setLineDiscounts] = (0, import_react.useState)({});
	const [discountLineId, setDiscountLineId] = (0, import_react.useState)(null);
	const subtotal = (0, import_react.useMemo)(() => cart.reduce((s, c) => s + computeDiscountedLineTotal(effectiveCost(c) * c.purchaseQuantity, lineDiscounts[c.productId]), 0), [
		cart,
		effectiveCost,
		lineDiscounts
	]);
	const grandTotal = (0, import_react.useMemo)(() => Math.max(0, subtotal - discount), [subtotal, discount]);
	const purchaseIntentSignature = (0, import_react.useMemo)(() => JSON.stringify({
		supplierId: supplier?.id ?? null,
		cst: cart.map((c) => [
			c.productId,
			c.purchasePackQty,
			c.purchaseQuantity,
			costOverrides[c.productId] ?? c.unitCost,
			lineDiscounts[c.productId]?.mode ?? "pct",
			lineDiscounts[c.productId]?.value ?? 0
		]),
		discount,
		amountPaid,
		paymentMethod
	}), [
		supplier,
		cart,
		costOverrides,
		lineDiscounts,
		discount,
		amountPaid,
		paymentMethod
	]);
	const intentSignatureRef = (0, import_react.useRef)("");
	(0, import_react.useEffect)(() => {
		if (intentSignatureRef.current !== "" && intentSignatureRef.current !== purchaseIntentSignature) setCheckoutKey(null);
		intentSignatureRef.current = purchaseIntentSignature;
	}, [purchaseIntentSignature]);
	const restoredRef = (0, import_react.useRef)(false);
	(0, import_react.useEffect)(() => {
		if (restoredRef.current) return;
		restoredRef.current = true;
		const saved = loadCartState();
		if (!saved || saved.cart.length === 0) return;
		setCart(saved.cart);
		if (saved.meta) {
			if (saved.meta.supplierId) {
				const match = suppliers.find((s) => String(s.id) === saved.meta.supplierId);
				if (match) setSupplier(match);
			}
			setDiscount(saved.meta.discount ?? 0);
			setDiscountPercent(saved.meta.discountPercent ?? "");
			if (saved.meta.discountMode) setDiscountMode(saved.meta.discountMode);
			setAmountPaid(saved.meta.amountPaid ?? "");
			if (saved.meta.paymentMethod) setPaymentMethod(saved.meta.paymentMethod);
			if (saved.meta.date) setDate(saved.meta.date);
		}
	}, [suppliers]);
	(0, import_react.useEffect)(() => {
		if (cart.length === 0) return;
		saveCartState(cart, {
			supplierId: supplier ? String(supplier.id) : null,
			discount,
			discountPercent,
			discountMode,
			amountPaid,
			paymentMethod,
			date
		});
	}, [
		cart,
		supplier,
		discount,
		discountPercent,
		discountMode,
		amountPaid,
		paymentMethod,
		date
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
	(0, import_react.useCallback)((productId) => {
		const product = products.find((p) => String(p.id) === String(productId));
		return {
			qty: product?.stockQuantity ?? 0,
			lowStock: product?.lowStockThreshold ?? 10
		};
	}, [products]);
	const toggleExpand = (0, import_react.useCallback)((itemId) => {
		setExpandedItems((prev) => {
			const next = new Set(prev);
			if (next.has(itemId)) next.delete(itemId);
			else next.add(itemId);
			return next;
		});
	}, []);
	const startEditCost = (0, import_react.useCallback)((itemId, productId, currentCost) => {
		setEditingCost(itemId);
		setEditingProductId(productId);
		setEditValue(String(costOverrides[productId] ?? currentCost));
	}, [costOverrides]);
	const commitCost = (0, import_react.useCallback)(() => {
		if (editingProductId) {
			const val = parseFloat(editValue);
			if (!isNaN(val) && val > 0) setCostOverrides((prev) => ({
				...prev,
				[editingProductId]: val
			}));
		}
		setEditingCost(null);
		setEditingProductId(null);
		setEditValue("");
	}, [editingProductId, editValue]);
	const handleEditKeyDown = (e) => {
		if (e.key === "Enter") commitCost();
		if (e.key === "Escape") {
			setEditingCost(null);
			setEditValue("");
		}
	};
	(0, import_react.useEffect)(() => {
		if (editingCost) editInputRef.current?.focus();
	}, [editingCost]);
	/**
	* The unit options for a line.
	*
	* A purchase is received in a pack: "Carton of 24" or "50 kg Bag". The base
	* unit and the measurement options are added when they add something the
	* pack does not already cover, so a simple pack is not followed by a
	* confusing list of near-duplicate choices.
	*/
	const getUnitChoices = (0, import_react.useCallback)((item) => {
		const product = products.find((p) => String(p.id) === String(item.productId));
		if (!product) return [];
		const pc = product.purchaseConfig;
		const baseId = String(product.baseUnitId || "piece");
		return buildUnitChoices({
			primary: [{
				id: "purchase-pack",
				label: pc?.name || "Purchase Pack",
				factor: pc?.quantity && pc.quantity > 0 ? Number(pc.quantity) : 1,
				price: Number(pc?.cost) || 0
			}],
			baseUnitId: baseId,
			baseUnitName: baseUnitName(baseId),
			includeBaseUnit: true
		});
	}, [products]);
	/**
	* Switch a line to a different unit, keeping the amount received constant.
	*
	* 2 cartons of 24 must become 48 pieces, not 2 pieces.
	*/
	const handleChangeUnit = (0, import_react.useCallback)((itemId, unitId) => {
		const item = cart.find((c) => c.id === itemId);
		if (!item) return;
		const choice = getUnitChoices(item).find((c) => c.id === unitId);
		if (!choice) return;
		const currentCost = costOverrides[item.productId] ?? item.unitCost;
		setCart((prev) => prev.map((c) => {
			if (c.id !== itemId) return c;
			const next = switchUnit({
				quantity: c.purchaseQuantity,
				factor: c.purchasePackQty,
				price: currentCost
			}, choice);
			return {
				...c,
				unitId: next.unitId,
				purchasePackName: next.label,
				purchasePackQty: next.factor,
				purchaseQuantity: next.quantity,
				unitCost: next.price,
				totalCost: next.quantity * next.price
			};
		}));
		setCostOverrides((prev) => {
			const r = { ...prev };
			delete r[item.productId];
			return r;
		});
	}, [
		cart,
		getUnitChoices,
		costOverrides
	]);
	const addToCart = (0, import_react.useCallback)((product) => {
		const raw = products.find((p) => String(p.id) === String(product.id)) ?? product;
		const pc = raw.purchaseConfig || {
			name: "Pack",
			quantity: 1,
			cost: 0
		};
		const baseUnitDef = getUnit(raw.baseUnitId || "piece") || {
			id: "piece",
			name: "Piece",
			measurementType: "count",
			baseFactor: 1,
			baseUnitId: "piece"
		};
		const packName = pc.name || `${pc.quantity} ${baseUnitDef.name}`;
		setCart((prev) => {
			if (prev.find((c) => c.productId === product.id)) return prev.map((c) => c.productId === product.id ? {
				...c,
				purchaseQuantity: c.purchaseQuantity + 1,
				totalCost: (c.purchaseQuantity + 1) * c.unitCost
			} : c);
			const item = {
				id: `pbi-${Date.now()}`,
				productId: raw.id,
				productName: raw.name,
				purchasePackName: packName,
				purchasePackQty: pc.quantity,
				purchaseQuantity: 1,
				baseUnitId: raw.baseUnitId,
				baseUnitName: baseUnitDef.name,
				unitCost: pc.cost,
				totalCost: pc.cost,
				unitId: "purchase-pack"
			};
			return [...prev, item];
		});
		setSearch("");
		setShowResults(false);
		searchBarRef.current?.focus();
	}, [products]);
	const updateQuantity = (0, import_react.useCallback)((itemId, delta) => {
		setCart((prev) => prev.map((c) => {
			if (c.id !== itemId) return c;
			const n = roundQuantity(c.purchaseQuantity + delta);
			if (n <= 0) return null;
			return {
				...c,
				purchaseQuantity: n,
				totalCost: n * c.unitCost
			};
		}).filter(Boolean));
	}, []);
	(0, import_react.useCallback)((item) => {
		const choices = getUnitChoices(item);
		const choice = choices.find((c) => c.id === item.unitId) ?? choices[0];
		return choice ? stepForChoice(choice) : 1;
	}, [getUnitChoices]);
	const removeItem = (0, import_react.useCallback)((itemId) => {
		const item = cart.find((c) => c.id === itemId);
		setCart((prev) => prev.filter((c) => c.id !== itemId));
		if (item) {
			setLineDiscounts((prev) => {
				const r = { ...prev };
				delete r[item.productId];
				return r;
			});
			setCostOverrides((prev) => {
				const r = { ...prev };
				delete r[item.productId];
				return r;
			});
		}
	}, [cart]);
	const handleQuickPay = (0, import_react.useCallback)((type) => {
		if (type === "full") setAmountPaid(String(grandTotal));
		else if (type === "half") setAmountPaid(String(Math.ceil(grandTotal / 2)));
		else setAmountPaid("0");
	}, [grandTotal]);
	useKeyboardShortcuts({
		onConfirm: () => {
			if (!supplier) {
				toast.error("Please select a supplier first");
				return;
			}
			if (cart.length === 0) {
				toast.error("Cart is empty");
				return;
			}
			setShowConfirm(true);
		},
		onFocusSearch: () => searchBarRef.current?.focus(),
		onFocusParty: () => {
			(partyPickerRef.current?.querySelector("button"))?.click();
		},
		onFocusQuantity: () => {
			const first = cart[0];
			if (!first) return;
			const choices = getUnitChoices(first);
			const choice = choices.find((c) => c.id === first.unitId) ?? choices[0];
			toast.info(choice ? `Quantity is ${first.purchaseQuantity} ${choice.label}. Use the + and − buttons to change it.` : "Add a product first.");
		},
		onFocusPayment: () => {
			if (typeof window !== "undefined" && window.innerWidth < 640) setShowMobilePayment(true);
			else setShowConfirm(true);
		}
	});
	const resetPurchase = (0, import_react.useCallback)(() => {
		setCart([]);
		setAmountPaid("");
		setDiscount(0);
		setDiscountPercent("");
		setCostOverrides({});
		setExpandedItems(/* @__PURE__ */ new Set());
		setCheckoutKey(null);
		clearCartState();
		setTimeout(() => searchBarRef.current?.focus(), 100);
	}, []);
	const handleRecordPurchase = (0, import_react.useCallback)(() => {
		if (saving) return;
		if (!supplier) {
			toast.error("Please select a supplier");
			return;
		}
		if (cart.length === 0) {
			toast.error("Cart is empty");
			return;
		}
		const paid = resolveTendered(amountPaid, grandTotal);
		const tender = computeTenderSummary(paid, grandTotal);
		const key = checkoutKey ?? createCheckoutKey();
		if (!checkoutKey) setCheckoutKey(key);
		setSaving(true);
		router3.post("/purchases", {
			checkout_idempotency_key: key,
			supplier_id: supplier.id,
			date,
			items: cart.map((c) => {
				const gross = (costOverrides[c.productId] ?? c.unitCost) * c.purchaseQuantity;
				const lineDiscount = lineDiscounts[c.productId];
				return {
					product_id: c.productId,
					purchase_pack_name: c.purchasePackName,
					purchase_pack_qty: c.purchasePackQty,
					purchase_quantity: c.purchaseQuantity,
					unit_cost: costOverrides[c.productId] ?? c.unitCost,
					total_cost: computeDiscountedLineTotal(gross, lineDiscount),
					discount_pct: lineDiscount?.mode === "pct" ? lineDiscount.value : null,
					discount_amount: lineDiscount?.mode === "flat" ? lineDiscount.value : 0
				};
			}),
			amount_tendered: paid,
			amount_paid: paid,
			payment_method: paymentMethod,
			payment_status: tender.outstanding <= 0 ? "paid" : tender.applied > 0 ? "partial" : "unpaid",
			status: "received",
			discount
		}, {
			onSuccess: () => {
				setReceiptTotal(grandTotal);
				setReceiptCount(cart.length);
				setShowReceipt(true);
				setShowMobilePayment(false);
				setCart([]);
				setAmountPaid("");
				setDiscount(0);
				setDiscountPercent("");
				setCostOverrides({});
				setExpandedItems(/* @__PURE__ */ new Set());
				setCheckoutKey(null);
				setSaving(false);
				toast.success("Purchase recorded successfully");
				setTimeout(() => searchBarRef.current?.focus(), 100);
			},
			onError: (errs) => {
				const first = Object.values(errs)[0];
				toast.error(String(first || "Failed to record purchase"));
				setSaving(false);
			},
			onFinish: () => setSaving(false)
		});
	}, [
		saving,
		supplier,
		cart,
		grandTotal,
		discount,
		paymentMethod,
		amountPaid,
		date,
		costOverrides,
		lineDiscounts,
		checkoutKey
	]);
	const getSellingUnitBreakdown = (0, import_react.useCallback)((item) => {
		const product = products.find((p) => p.id === item.productId);
		if (!product) return [];
		return product.sellingUnits.map((su) => {
			const costPerUnit = calculateSellingUnitCost(product, su.id);
			const yieldQty = item.purchaseQuantity * (item.purchasePackQty / su.quantity);
			const revenue = yieldQty * su.salePrice;
			const { profit, marginPercent } = calculateMargin(su.salePrice, costPerUnit);
			return {
				name: su.name,
				costPerUnit,
				yieldQty,
				revenue,
				profit,
				marginPercent,
				salePrice: su.salePrice
			};
		});
	}, [products]);
	const desktopLines = cart.map((item) => {
		const choices = getUnitChoices(item);
		const choice = choices.find((c) => c.id === item.unitId) ?? choices[0];
		const cost = effectiveCost(item);
		return {
			id: item.id,
			productId: item.productId,
			name: item.productName,
			detail: item.baseUnitName,
			units: choices.map((c) => ({
				id: c.id,
				label: c.label
			})),
			unitId: item.unitId,
			quantity: item.purchaseQuantity,
			step: choice ? stepForChoice(choice) : 1,
			unitPrice: cost,
			total: computeDiscountedLineTotal(cost * item.purchaseQuantity, lineDiscounts[item.productId]),
			discount: lineDiscounts[item.productId] ?? NO_LINE_DISCOUNT
		};
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "h-full flex flex-col overflow-hidden",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-4 py-3 border-b border-border bg-card shrink-0 sm:px-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hidden items-center justify-center size-10 rounded-xl bg-amber-500/10 text-amber-600 sm:flex",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, { className: "size-5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "text-lg font-bold text-foreground leading-tight",
									children: "New Purchase"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-muted-foreground",
								children: [
									new Date(date).toLocaleDateString("en-PK", {
										weekday: "short",
										day: "numeric",
										month: "short",
										year: "numeric"
									}),
									" · ",
									(/* @__PURE__ */ new Date()).toLocaleTimeString("en-PK", {
										hour: "2-digit",
										minute: "2-digit"
									})
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setShowShortcuts(true),
							title: "Keyboard shortcuts",
							"aria-label": "Keyboard shortcuts",
							className: "flex items-center justify-center size-7 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Keyboard, { className: "size-4" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							ref: partyPickerRef,
							className: "w-56",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartyPicker, {
								role: "supplier",
								value: supplier,
								parties: suppliers,
								onChange: setSupplier,
								onCreated: (created) => {
									setCreatedSupplierList((prev) => prev.some((s) => s.id === created.id) ? prev : [...prev, created]);
								},
								canCreate: canCreateContact,
								placeholder: "Select supplier"
							})
						})]
					})]
				}), supplier && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: cn("mt-1.5 text-[10px]", supplier.currentBalance > 0 ? "text-amber-600 font-medium" : supplier.currentBalance < 0 ? "text-emerald-600 font-medium" : "text-muted-foreground"),
					children: supplier.currentBalance > 0 ? `You owe: ${formatCurrency(supplier.currentBalance)}` : supplier.currentBalance < 0 ? `Credit: ${formatCurrency(Math.abs(supplier.currentBalance))}` : "Balance: Rs. 0"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TransactionSearchBar, {
				ref: searchBarRef,
				search,
				onSearchChange: setSearch,
				showResults,
				onShowResultsChange: setShowResults,
				results: filteredProducts.map((p) => ({
					id: p.id,
					name: p.name,
					sku: p.sku,
					sellingUnits: [{
						name: p.purchaseConfig?.name || "Pack",
						salePrice: p.purchaseConfig?.cost
					}]
				})),
				onAddProduct: addToCart,
				placeholder: "Search product by name or SKU... (Enter to add)",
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
										className: "w-[28%]",
										children: "Product"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-24",
										children: "Pack"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-20 text-center",
										children: "Qty"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-24 text-right",
										children: "Cost"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-16 text-right",
										children: "Disc"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, {
										className: "w-24 text-right",
										children: "Total"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Th, { className: "w-8" })
								]
							}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: cart.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
								colSpan: 8,
								className: "text-center py-16 text-sm text-muted-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Store, { className: "size-10 text-muted-foreground/20 mx-auto mb-3" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-medium text-foreground",
										children: "No items yet"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs mt-1",
										children: "Search for a product above, press Enter to add"
									})
								]
							}) }) : desktopLines.map((line, idx) => {
								const item = cart.find((c) => c.id === line.id);
								const breakdown = getSellingUnitBreakdown(item);
								const isExpanded = expandedItems.has(item.id);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TransactionItemRow, {
									line,
									index: idx,
									onQuantityChange: (delta) => updateQuantity(item.id, delta),
									onQuantityInput: (value) => updateQuantity(item.id, value - item.purchaseQuantity),
									onUnitChange: (unitId) => handleChangeUnit(item.id, unitId),
									onPriceClick: () => startEditCost(item.id, item.productId, effectiveCost(item)),
									onDiscountClick: () => setDiscountLineId(item.id),
									onRemove: () => removeItem(item.id),
									canEditPrice: true
								}, line.id), breakdown.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
									className: "border-b border-border bg-muted/20",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
										colSpan: 8,
										className: "px-3 py-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											onClick: () => toggleExpand(item.id),
											className: "flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors",
											children: [isExpanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "size-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "size-3" }), "Sell as:"]
										}), isExpanded && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "mt-1 flex flex-wrap gap-1",
											children: breakdown.map((su) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-[10px] px-1.5 py-0.5 rounded bg-muted/50 inline-flex items-center gap-1",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-medium text-foreground",
														children: su.name
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-muted-foreground",
														children: [
															"@",
															formatCurrency(su.costPerUnit),
															" → ",
															formatCurrency(su.salePrice)
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: cn("font-medium", su.marginPercent > 0 ? "text-emerald-600" : "text-red-500"),
														children: [su.marginPercent.toFixed(0), "%"]
													})
												]
											}, su.name))
										})]
									})
								})] });
							}) })]
						}), editingCost && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 border-t border-border bg-muted/30 px-4 py-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs text-muted-foreground",
									children: ["Unit cost for ", cart.find((c) => c.id === editingCost)?.productName]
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
									onBlur: commitCost,
									onKeyDown: handleEditKeyDown,
									"aria-label": "Edit unit cost",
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
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex-1 min-h-0 overflow-y-auto sm:hidden",
				style: { paddingBottom: "var(--kb-inset)" },
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(MobilePageContainer, {
					className: "space-y-3",
					children: [cart.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileEmptyState, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {}),
						title: "No items yet",
						description: "Search by name or SKU to add a product to the bill."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileCartList, {
						items: cart.map((c) => {
							const choices = getUnitChoices(c);
							const gross = effectiveCost(c) * c.purchaseQuantity;
							return {
								id: c.id,
								productId: c.productId,
								productName: c.productName,
								packName: c.purchasePackName,
								baseUnitName: c.baseUnitName,
								quantity: c.purchaseQuantity,
								unitCost: effectiveCost(c),
								totalCost: computeDiscountedLineTotal(gross, lineDiscounts[c.productId]),
								sellingUnits: choices.map((ch) => ({
									id: ch.id,
									name: ch.label
								})),
								selectedUnitId: c.unitId,
								unitQty: c.purchasePackQty,
								discount: lineDiscounts[c.productId] ?? NO_LINE_DISCOUNT
							};
						}),
						costLabel: "Cost",
						getStep: (item) => {
							const choice = (item.sellingUnits ?? []).find((u) => u.id === item.selectedUnitId);
							return choice ? stepForChoice({
								...choice,
								factor: item.unitQty ?? 1,
								price: 0
							}) : 1;
						},
						onUpdateQty: (id, delta) => updateQuantity(id, delta),
						onRemove: (id) => removeItem(id),
						onPriceChange: (productId, newPrice) => {
							setCostOverrides((prev) => ({
								...prev,
								[productId]: newPrice
							}));
						},
						onDiscountChange: (id, discount) => {
							const item = cart.find((c) => c.productId === id || c.id === id);
							if (!item) return;
							setLineDiscounts((prev) => {
								const r = { ...prev };
								if (isLineDiscounted(discount)) r[item.productId] = discount;
								else delete r[item.productId];
								return r;
							});
						},
						onChangeUnit: (id, unitId) => {
							const item = cart.find((c) => c.productId === id || c.id === id);
							if (item) handleChangeUnit(item.id, unitId);
						}
					})]
				})
			}),
			cart.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(MobileStickyActions, {
				standalone: true,
				hidden: showMobilePayment,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileCartActions, {
						discount,
						onDiscount: () => setDiscountSummaryOpen(true),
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
						onClick: () => {
							if (!supplier) {
								toast.error("Please select a supplier first");
								return;
							}
							setShowMobilePayment(true);
						},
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
				title: "Bill discount",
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
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "hidden sm:block sm:shrink-0",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentPanel, {
						paymentMethod,
						onMethodChange: setPaymentMethod,
						amountPaid,
						onAmountChange: setAmountPaid,
						grandTotal,
						cartEmpty: cart.length === 0,
						onClear: () => cart.length > 0 ? setShowClearConfirm(true) : resetPurchase(),
						onRecord: () => {
							if (!supplier) {
								toast.error("Please select a supplier first");
								return;
							}
							if (cart.length === 0) {
								toast.error("Cart is empty");
								return;
							}
							setShowConfirm(true);
						},
						onQuickPay: handleQuickPay,
						processing: saving,
						documentLabel: "Purchase",
						holdLabel: "Save Draft",
						recordLabel: "Record Purchase",
						showHold: false
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmTransactionDialog, {
						open: showConfirm,
						onOpenChange: setShowConfirm,
						itemCount: cart.length,
						items: cart.map((c) => ({
							name: c.productName,
							qty: c.purchaseQuantity,
							cost: effectiveCost(c),
							total: effectiveCost(c) * c.purchaseQuantity,
							unitName: c.purchasePackName
						})),
						subtotal,
						discount,
						grandTotal,
						amountPaid,
						partyName: supplier?.name ?? null,
						showParty: !!supplier,
						paymentMethod,
						title: "Confirm Purchase",
						actionLabel: "Record Purchase",
						documentLabel: "Purchase",
						partyLabel: "Supplier",
						onConfirm: handleRecordPurchase,
						processing: saving
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmClearDialog, {
						open: showClearConfirm,
						onOpenChange: setShowClearConfirm,
						itemCount: cart.length,
						onConfirm: () => {
							resetPurchase();
							toast.success("Cart cleared");
						}
					})
				]
			}),
			" ",
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobilePaymentDrawer, {
				open: showMobilePayment,
				onClose: () => setShowMobilePayment(false),
				onConfirm: handleRecordPurchase,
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
				partySelected: !!supplier,
				canCredit: true,
				documentLabel: "Purchase",
				processing: saving,
				parties: suppliers,
				onPartySelect: setSupplier,
				onPartyCreated: (created) => {
					setCreatedSupplierList((prev) => prev.some((s) => s.id === created.id) ? prev : [...prev, created]);
				},
				canCreateParty: canCreateContact,
				partyRole: "supplier",
				partyLabel: "Supplier",
				footer: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							setShowMobilePayment(false);
							resetPurchase();
						},
						className: "flex-1 h-11 rounded-xl border border-input text-sm font-medium text-muted-foreground hover:text-foreground transition-colors",
						children: "Clear Cart"
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: showReceipt,
				onOpenChange: (v) => {
					if (!v) setShowReceipt(false);
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-sm gap-0 p-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, {
						className: "p-5 pb-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
							className: "text-base",
							children: "Purchase Recorded"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-emerald-50 dark:bg-emerald-500/10 p-4 text-center",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-10 text-emerald-500 mx-auto mb-2" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-foreground",
										children: "Purchase recorded"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm text-muted-foreground mt-1",
										children: [
											receiptCount,
											" item",
											receiptCount > 1 ? "s" : "",
											" · ",
											formatCurrency(receiptTotal)
										]
									}),
									supplier && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground mt-0.5",
										children: supplier.name
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									size: "sm",
									className: "flex-1 gap-1",
									disabled: !receiptId,
									onClick: () => router3.visit(`/purchases/${receiptId}/print`),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "size-3.5" }), " Print Bill"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									size: "sm",
									className: "flex-1 gap-1",
									disabled: !receiptId,
									onClick: () => {
										setShowReceipt(false);
										router3.visit(`/purchases/${receiptId}`);
									},
									children: ["View ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "size-3.5" })]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								className: "w-full gap-1",
								onClick: () => {
									setShowReceipt(false);
									resetPurchase();
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" }), " New Purchase"]
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuickProductSheet, {
				open: showQuickProduct,
				onOpenChange: setShowQuickProduct,
				unitLabel: "Piece",
				priceLabel: "Purchase cost",
				priceKind: "purchase",
				initialName: quickProductName,
				onCreated: (created) => {
					const product = normalizePurchaseProduct(created);
					setCreatedProducts((prev) => prev.some((p) => String(p.id) === String(product.id)) ? prev : [...prev, product]);
					addToCart(product);
					setSearch("");
					setShowResults(false);
				}
			}),
			discountLineId !== null && (() => {
				const line = cart.find((c) => c.id === discountLineId);
				if (!line) return null;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LineDiscountEditor, {
					open: discountLineId !== null,
					onOpenChange: (open) => {
						if (!open) setDiscountLineId(null);
					},
					productName: line.productName,
					lineTotal: effectiveCost(line) * line.purchaseQuantity,
					discount: lineDiscounts[line.productId] ?? NO_LINE_DISCOUNT,
					onApply: (discount) => {
						setLineDiscounts((prev) => {
							const r = { ...prev };
							if (isLineDiscounted(discount)) r[line.productId] = discount;
							else delete r[line.productId];
							return r;
						});
					}
				});
			})(),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutHelpDialog, {
				open: showShortcuts,
				onOpenChange: setShowShortcuts,
				documentLabel: "purchase",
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
export { PurchaseBillPage as default };
