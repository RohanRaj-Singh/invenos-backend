import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { i as generatedSales, n as mockProducts, r as generatedPayments } from "./inventory-DPqX6hYf.js";
//#region resources/js/data/pos.ts
var COLORS = [
	"from-sky-500/20 to-sky-600/10",
	"from-violet-500/20 to-violet-600/10",
	"from-emerald-500/20 to-emerald-600/10",
	"from-amber-500/20 to-amber-600/10",
	"from-rose-500/20 to-rose-600/10",
	"from-cyan-500/20 to-cyan-600/10",
	"from-orange-500/20 to-orange-600/10",
	"from-pink-500/20 to-pink-600/10"
];
var posProducts = mockProducts.filter((p) => p.status !== "out-of-stock").map((p, i) => ({
	...p,
	_color: COLORS[i % COLORS.length]
}));
function filterPOSProducts(search, category) {
	let result = posProducts;
	if (search) {
		const q = search.toLowerCase();
		result = result.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.barcode.includes(q));
	}
	if (category !== "all") result = result.filter((p) => p.category === category);
	return result;
}
//#endregion
//#region resources/js/data/sales.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var allSales = generatedSales;
var allPayments = generatedPayments;
var settings = structuredClone({
	business: {
		businessName: "Invenos",
		businessLogo: "",
		address: "123 Main Street, Lahore, Pakistan",
		phone: "+92 300 1234567",
		email: "info@invenos.com",
		website: "https://invenos.com",
		currency: "PKR",
		currencySymbol: "Rs.",
		timezone: "Asia/Karachi",
		dateFormat: "YYYY-MM-DD",
		timeFormat: "12h",
		description: "Cloud Inventory & POS System"
	},
	pos: {
		defaultCustomer: "Walk-in Customer",
		defaultPaymentMethod: "cash",
		receiptSize: "80mm",
		autoPrintReceipt: false,
		showProductImages: true,
		enableHoldSales: true,
		barcodeScannerEnabled: true,
		keyboardShortcutsEnabled: true,
		confirmBeforeDeleting: true,
		autoFocusBarcode: false
	},
	inventory: {
		allowNegativeStock: false,
		lowStockThreshold: 10,
		defaultStockUnit: "piece",
		autoGenerateSKU: true,
		barcodeFormat: "CODE128",
		defaultCategory: "",
		stockValuationMethod: "fifo"
	},
	sales: {
		invoicePrefix: "INV-",
		invoiceNumberFormat: "{PREFIX}{NUMBER}",
		defaultTax: 0,
		defaultDiscount: 0,
		allowPriceOverride: true,
		allowBackdatedSales: false,
		roundTotals: true,
		enableDraftSales: false
	},
	purchases: {
		purchasePrefix: "PUR-",
		purchaseNumberFormat: "{PREFIX}{NUMBER}",
		autoUpdateCostPrice: true,
		defaultSupplier: "",
		allowBackdatedPurchases: false,
		requireSupplier: true
	},
	receipt: {
		headerText: "Thank you for your business!",
		footerText: "Goods once sold will not be taken back.",
		showBusinessLogo: true,
		printAddress: true,
		printPhone: true,
		printTaxNumber: false,
		printBarcode: false,
		printQRCode: false,
		paperWidth: 80
	}
});
function getSalesSettings() {
	return settings.sales;
}
function getPurchaseSettings() {
	return settings.purchases;
}
//#endregion
//#region resources/js/domain/transactions/validation.ts
var itemsRequiredRule = { check(cart) {
	if (!cart.items || cart.items.length === 0) return "At least one item is required";
	return null;
} };
var partyRequiredRule = { check(cart, strategy) {
	if (strategy.requiresParty && typeof strategy.requiresParty === "function" && strategy.requiresParty()) return "Party is required";
	return null;
} };
function validateCart(cart, strategy) {
	const errors = [];
	for (const rule of strategy.getValidationRules()) {
		const error = rule.check(cart, strategy);
		if (error) errors.push(error);
	}
	return errors;
}
//#endregion
//#region resources/js/domain/transactions/reference.ts
function generateInvoiceRef(prefix, sequence) {
	return `${prefix}-${String(1e3 + sequence).slice(-3)}`;
}
//#endregion
//#region resources/js/features/transactions/cart/cart-domain.ts
function cartItemToLineItem(item) {
	return {
		id: item.id,
		productId: item.productId,
		productName: item.name,
		sku: void 0,
		unitId: item.sellingUnitId ?? "",
		unitName: item.packagingName,
		quantity: item.packagingQuantity,
		baseUnitFactor: item.baseUnitQuantity,
		baseQuantity: item.baseQuantity,
		unitPrice: item.unitPrice,
		total: item.total,
		category: item.category
	};
}
function buildCartState(items, partyId, partyName, discount, discountPct, paymentMethod, amountPaid) {
	return {
		items: items.map((item) => ({
			...cartItemToLineItem(item),
			priceOverride: item.priceOverride
		})),
		partyId,
		partyName,
		discount,
		discountPct,
		paymentMethod,
		amountPaid
	};
}
[
	{
		id: "exp-cat-01",
		name: "Rent",
		description: "Office, shop, or storage rent payments",
		color: "#ef4444",
		icon: "Building2",
		active: true
	},
	{
		id: "exp-cat-02",
		name: "Electricity",
		description: "Electricity bills and utility charges",
		color: "#f59e0b",
		icon: "Zap",
		active: true
	},
	{
		id: "exp-cat-03",
		name: "Water",
		description: "Water supply and utility bills",
		color: "#3b82f6",
		icon: "Droplets",
		active: true
	},
	{
		id: "exp-cat-04",
		name: "Internet",
		description: "Internet and phone bills",
		color: "#8b5cf6",
		icon: "Wifi",
		active: true
	},
	{
		id: "exp-cat-05",
		name: "Salaries",
		description: "Employee salaries and wages",
		color: "#06b6d4",
		icon: "Users",
		active: true
	},
	{
		id: "exp-cat-06",
		name: "Fuel",
		description: "Fuel for vehicles and generators",
		color: "#ec4899",
		icon: "Fuel",
		active: true
	},
	{
		id: "exp-cat-07",
		name: "Transport",
		description: "Logistics and transportation costs",
		color: "#f97316",
		icon: "Truck",
		active: true
	},
	{
		id: "exp-cat-08",
		name: "Packaging",
		description: "Packaging materials and supplies",
		color: "#14b8a6",
		icon: "Package",
		active: true
	},
	{
		id: "exp-cat-09",
		name: "Repairs & Maintenance",
		description: "Equipment and property maintenance",
		color: "#6366f1",
		icon: "Wrench",
		active: true
	},
	{
		id: "exp-cat-10",
		name: "Cleaning",
		description: "Cleaning supplies and services",
		color: "#a855f7",
		icon: "SprayCan",
		active: true
	},
	{
		id: "exp-cat-11",
		name: "Office Supplies",
		description: "Stationery and office consumables",
		color: "#0ea5e9",
		icon: "NotebookPen",
		active: true
	},
	{
		id: "exp-cat-12",
		name: "Marketing",
		description: "Advertising and promotional activities",
		color: "#e11d48",
		icon: "Megaphone",
		active: true
	},
	{
		id: "exp-cat-13",
		name: "Miscellaneous",
		description: "Other business expenses",
		color: "#78716c",
		icon: "Ellipsis",
		active: true
	},
	{
		id: "exp-cat-15",
		name: "Equipment",
		description: "Equipment purchase and leasing",
		color: "#64748b",
		icon: "Monitor",
		active: true
	}
].map((c) => ({
	...c,
	expenseCount: 0,
	totalSpent: 0,
	lastUsed: null
}));
//#endregion
//#region resources/js/data/contacts.ts
var mockContacts = [
	{
		id: "ct-001",
		type: "person",
		roles: ["customer"],
		name: "Muhammad Ali",
		phone: "0300-1234567",
		email: "m.ali@gmail.com",
		cnic: "35201-1234567-1",
		address: "House 12, Street 5, Gulberg, Lahore",
		openingBalance: 4500,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-06-15",
		updatedAt: "2026-06-20",
		lastActivity: "2026-06-22"
	},
	{
		id: "ct-002",
		type: "person",
		roles: ["customer"],
		name: "Fatima Noor",
		phone: "0334-7654321",
		email: "fatima.noor@yahoo.com",
		cnic: "35201-2345678-2",
		address: "Flat 3B, Al-Falah Apartments, Johar Town, Lahore",
		openingBalance: 0,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-08-20",
		updatedAt: "2026-06-19",
		lastActivity: "2026-06-21"
	},
	{
		id: "ct-003",
		type: "person",
		roles: ["customer"],
		name: "Ahmed Raza",
		phone: "0345-9876543",
		email: "ahmed.raza@hotmail.com",
		cnic: "35201-3456789-3",
		address: "House 8, Block B, DHA Phase 4, Lahore",
		openingBalance: 2200,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-11-10",
		updatedAt: "2026-06-18",
		lastActivity: "2026-06-20"
	},
	{
		id: "ct-004",
		type: "person",
		roles: ["customer"],
		name: "Saima Akhtar",
		phone: "0311-4567890",
		email: "saima.akhtar@gmail.com",
		address: "House 45, Street 12, Model Town, Lahore",
		openingBalance: 0,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2026-01-05",
		updatedAt: "2026-06-17",
		lastActivity: "2026-06-19"
	},
	{
		id: "ct-005",
		type: "person",
		roles: ["customer"],
		name: "Hassan Shah",
		phone: "0301-1122334",
		email: "hassan.shah@gmail.com",
		address: "Shop 3, Main Market, Iqbal Town, Lahore",
		openingBalance: 8500,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-03-01",
		updatedAt: "2026-06-16",
		lastActivity: "2026-06-18"
	},
	{
		id: "ct-006",
		type: "person",
		roles: ["customer"],
		name: "Bilal Ahmed",
		phone: "0333-5566778",
		email: "bilal.ahmed@gmail.com",
		address: "House 20, Street 8, Garden Town, Lahore",
		openingBalance: 0,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2026-02-14",
		updatedAt: "2026-06-15",
		lastActivity: "2026-06-17"
	},
	{
		id: "ct-007",
		type: "person",
		roles: ["customer"],
		name: "Khalida Parveen",
		phone: "0346-7788990",
		email: "khalida.p@yahoo.com",
		address: "House 3, Block C, Samnabad, Faisalabad",
		openingBalance: 1200,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-09-22",
		updatedAt: "2026-06-14",
		lastActivity: "2026-06-16"
	},
	{
		id: "ct-008",
		type: "person",
		roles: ["customer"],
		name: "Tariq Mehmood",
		phone: "0300-9988776",
		email: "tariq.mehmood@gmail.com",
		address: "Office 5, Trade Centre, Main Boulevard, Lahore",
		openingBalance: 15e3,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-04-10",
		updatedAt: "2026-06-13",
		lastActivity: "2026-06-15"
	},
	{
		id: "ct-009",
		type: "person",
		roles: ["customer"],
		name: "Zainab Ali",
		phone: "0311-2233445",
		email: "zainab.ali@gmail.com",
		address: "House 15, Street 3, Faisal Town, Lahore",
		openingBalance: 0,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2026-03-20",
		updatedAt: "2026-06-12",
		lastActivity: "2026-06-14"
	},
	{
		id: "ct-010",
		type: "person",
		roles: ["customer"],
		name: "Nadia Hussain",
		phone: "0334-1122334",
		email: "nadia.h@hotmail.com",
		address: "Flat 7, Al-Noor Heights, Gulshan-e-Ravi, Lahore",
		openingBalance: 3200,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-12-01",
		updatedAt: "2026-06-11",
		lastActivity: "2026-06-13"
	},
	{
		id: "ct-011",
		type: "person",
		roles: ["customer"],
		name: "Muhammad Usman",
		phone: "0345-5566778",
		email: "usman.m@yahoo.com",
		address: "House 2, Street 10, Phase 5, DHA, Lahore",
		openingBalance: 0,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-07-15",
		updatedAt: "2026-06-10",
		lastActivity: "2026-06-12"
	},
	{
		id: "ct-012",
		type: "person",
		roles: ["customer"],
		name: "Farhan Ali",
		phone: "0301-4455667",
		email: "farhan.ali@gmail.com",
		address: "Shop 12, Saddar Bazaar, Rawalpindi",
		openingBalance: 5600,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-05-20",
		updatedAt: "2026-06-09",
		lastActivity: "2026-06-11"
	},
	{
		id: "ct-013",
		type: "person",
		roles: ["customer"],
		name: "Nasreen Akhtar",
		phone: "0333-7788990",
		email: "nasreen.akhtar@gmail.com",
		address: "House 30, Street 7, Satellite Town, Rawalpindi",
		openingBalance: 0,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2026-04-01",
		updatedAt: "2026-06-08",
		lastActivity: "2026-06-10"
	},
	{
		id: "ct-014",
		type: "person",
		roles: ["customer"],
		name: "Imran Khan",
		phone: "0300-3344556",
		email: "imran.khan@gmail.com",
		address: "Office 10, Plaza 66, The Mall, Lahore",
		openingBalance: 22e3,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-01-20",
		updatedAt: "2026-06-07",
		lastActivity: "2026-06-09"
	},
	{
		id: "ct-015",
		type: "person",
		roles: ["customer"],
		name: "Ayesha Khan",
		phone: "0346-9988776",
		email: "ayesha.khan@gmail.com",
		address: "House 5, Block A, Gulshan-e-Maymar, Karachi",
		openingBalance: 1800,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-10-10",
		updatedAt: "2026-06-06",
		lastActivity: "2026-06-08"
	},
	{
		id: "ct-016",
		type: "person",
		roles: ["customer"],
		name: "Shabnam Shah",
		phone: "0311-6677889",
		email: "shabnam.shah@gmail.com",
		address: "House 22, Street 4, Clifton, Karachi",
		openingBalance: 0,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2026-05-15",
		updatedAt: "2026-06-05",
		lastActivity: "2026-06-07"
	},
	{
		id: "ct-017",
		type: "organization",
		roles: ["supplier"],
		name: "ABC Traders",
		contactPerson: "Mr. Khalid Mehmood",
		phone: "042-35761234",
		email: "info@abctraders.pk",
		address: "13-Km, Multan Road, Lahore",
		openingBalance: 45e3,
		balanceType: "payable",
		currentBalance: 0,
		createdAt: "2025-01-05",
		updatedAt: "2026-06-20",
		lastActivity: "2026-06-22"
	},
	{
		id: "ct-018",
		type: "organization",
		roles: ["supplier"],
		name: "Al-Noor Trading Co.",
		contactPerson: "Mr. Rashid Ahmad",
		phone: "042-36889001",
		email: "alnoor@example.com",
		address: "Shop 4, Trade Plaza, Gulberg, Lahore",
		openingBalance: 12e3,
		balanceType: "payable",
		currentBalance: 0,
		createdAt: "2025-02-10",
		updatedAt: "2026-06-19",
		lastActivity: "2026-06-21"
	},
	{
		id: "ct-019",
		type: "organization",
		roles: ["supplier"],
		name: "City Distributors",
		contactPerson: "Mr. Naveed Iqbal",
		phone: "0300-8245567",
		email: "info@citydist.com",
		address: "18-Km, Ferozepur Road, Lahore",
		openingBalance: 28e3,
		balanceType: "payable",
		currentBalance: 0,
		createdAt: "2025-03-15",
		updatedAt: "2026-06-18",
		lastActivity: "2026-06-20"
	},
	{
		id: "ct-020",
		type: "organization",
		roles: ["customer"],
		name: "Beauty World Cosmetics",
		contactPerson: "Mrs. Sana Ullah",
		phone: "0311-4567890",
		email: "info@beautyworld.pk",
		address: "Shop 12, Liberty Market, Gulberg, Lahore",
		openingBalance: 6400,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-04-20",
		updatedAt: "2026-06-17",
		lastActivity: "2026-06-19"
	},
	{
		id: "ct-021",
		type: "organization",
		roles: ["customer", "supplier"],
		name: "Mobile Hub Lahore",
		contactPerson: "Mr. Adnan Malik",
		phone: "0301-7890123",
		email: "adnan@mobilehub.pk",
		address: "Shop 5, Hafeez Center, The Mall, Lahore",
		openingBalance: 9500,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-05-25",
		updatedAt: "2026-06-16",
		lastActivity: "2026-06-18"
	},
	{
		id: "ct-022",
		type: "organization",
		roles: ["supplier"],
		name: "Industrial Mart Lahore",
		contactPerson: "Mr. Omar Farooq",
		phone: "042-37894561",
		email: "info@surgicalmart.pk",
		address: "3-Km, Raiwind Road, Lahore",
		openingBalance: 32e3,
		balanceType: "payable",
		currentBalance: 0,
		createdAt: "2025-06-01",
		updatedAt: "2026-06-15",
		lastActivity: "2026-06-17"
	},
	{
		id: "ct-023",
		type: "organization",
		roles: ["supplier"],
		name: "National Foods Distribution",
		contactPerson: "Mr. Faisal Javed",
		phone: "042-35778899",
		email: "faisal@nfoods.pk",
		address: "42-Km, Sheikhupura Road, Lahore",
		openingBalance: 15e3,
		balanceType: "payable",
		currentBalance: 0,
		createdAt: "2025-07-10",
		updatedAt: "2026-06-14",
		lastActivity: "2026-06-16"
	},
	{
		id: "ct-024",
		type: "organization",
		roles: ["customer"],
		name: "Al-Shifa Traders",
		contactPerson: "Mr. Zain Abbas",
		phone: "042-35761234",
		email: "info@alshifatraders.pk",
		address: "Shop 8, Main Market, Johar Town, Lahore",
		openingBalance: 3800,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-08-05",
		updatedAt: "2026-06-13",
		lastActivity: "2026-06-15"
	},
	{
		id: "ct-025",
		type: "organization",
		roles: ["supplier"],
		name: "Getz Trading Pakistan",
		contactPerson: "Mr. Hussain Ahmad",
		phone: "021-34567890",
		email: "info@getztrading.pk",
		address: "32-Km, National Highway, Karachi",
		openingBalance: 56e3,
		balanceType: "payable",
		currentBalance: 0,
		createdAt: "2025-09-01",
		updatedAt: "2026-06-12",
		lastActivity: "2026-06-14"
	},
	{
		id: "ct-026",
		type: "organization",
		roles: ["supplier", "customer"],
		name: "Khan & Sons Distributors",
		contactPerson: "Mr. Sohail Ahmed",
		phone: "0300-4466889",
		email: "sohail@khansons.pk",
		address: "12-Km, G.T. Road, Gujranwala",
		openingBalance: 18500,
		balanceType: "payable",
		currentBalance: 0,
		createdAt: "2025-10-15",
		updatedAt: "2026-06-11",
		lastActivity: "2026-06-13"
	},
	{
		id: "ct-027",
		type: "organization",
		roles: ["customer"],
		name: "Green Traders",
		contactPerson: "Mr. Junaid Iqbal",
		phone: "0311-2233445",
		email: "info@greentraders.pk",
		address: "Shop 15, Allama Iqbal Town, Lahore",
		openingBalance: 1200,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2025-11-20",
		updatedAt: "2026-06-10",
		lastActivity: "2026-06-12"
	},
	{
		id: "ct-028",
		type: "organization",
		roles: ["supplier"],
		name: "Unilever Pakistan",
		contactPerson: "Mr. Waqar Younis",
		phone: "021-35678901",
		email: "waqar@unilever.pk",
		address: "Avari Plaza, Fatima Jinnah Road, Karachi",
		openingBalance: 78e3,
		balanceType: "payable",
		currentBalance: 0,
		createdAt: "2026-01-05",
		updatedAt: "2026-06-09",
		lastActivity: "2026-06-11"
	},
	{
		id: "ct-029",
		type: "organization",
		roles: ["customer"],
		name: "Bismillah Grocers",
		contactPerson: "Mr. Rizwan Ahmed",
		phone: "0334-7788990",
		email: "rizwan@bismillah.com",
		address: "Shop 2, Main Bazaar, Sialkot",
		openingBalance: 0,
		balanceType: "receivable",
		currentBalance: 0,
		createdAt: "2026-02-10",
		updatedAt: "2026-06-08",
		lastActivity: "2026-06-10"
	},
	{
		id: "ct-030",
		type: "organization",
		roles: ["supplier"],
		name: "Abbott Distribution Pakistan",
		contactPerson: "Mr. Kamran Aslam",
		phone: "021-34561234",
		email: "kamran@abbottdist.pk",
		address: "Plot 25, Sector 15, Korangi Industrial Area, Karachi",
		openingBalance: 92e3,
		balanceType: "payable",
		currentBalance: 0,
		createdAt: "2025-04-01",
		updatedAt: "2026-06-07",
		lastActivity: "2026-06-09"
	}
];
//#endregion
//#region resources/js/data/financial-transactions.ts
var financialTransactions = [];
function initFinancialTransactions() {
	const fts = [];
	let idx = 0;
	for (const contact of mockContacts) if (contact.openingBalance !== 0) {
		idx++;
		fts.push({
			id: `ft-${String(idx).padStart(3, "0")}`,
			contactId: contact.id,
			direction: contact.balanceType === "receivable" ? "in" : "out",
			type: "adjustment",
			date: contact.createdAt,
			amount: contact.openingBalance,
			method: "cash",
			reference: "OPENING",
			description: "Opening balance",
			createdBy: "System",
			createdAt: contact.createdAt
		});
	}
	for (const sale of allSales) {
		const contact = findContactForSale(sale);
		if (!contact) continue;
		idx++;
		fts.push({
			id: `ft-${String(idx).padStart(3, "0")}`,
			contactId: contact.id,
			direction: "in",
			type: "invoice",
			date: sale.date,
			amount: sale.grandTotal,
			method: "cash",
			reference: sale.invoiceNumber,
			description: `Sale — ${sale.items.length} item(s)`,
			linkedSaleId: sale.id,
			createdBy: sale.createdBy,
			createdAt: sale.date
		});
		const salePayments = allPayments.filter((p) => p.saleId === sale.id);
		for (const payment of salePayments) {
			idx++;
			fts.push({
				id: `ft-${String(idx).padStart(3, "0")}`,
				contactId: contact.id,
				direction: "in",
				type: "collection",
				date: payment.date,
				amount: payment.amount,
				method: payment.method,
				reference: payment.reference,
				description: `Payment received`,
				linkedSaleId: sale.id,
				createdBy: "System",
				createdAt: payment.date
			});
		}
	}
	financialTransactions = fts;
	syncBalances();
}
function findContactForSale(sale) {
	if (sale.customerName) {
		const name = sale.customerName.toLowerCase();
		return mockContacts.find((c) => name.includes(c.name.toLowerCase().split(" ")[0]?.toLowerCase() || ""));
	}
}
function syncBalances() {
	const balanceMap = /* @__PURE__ */ new Map();
	for (const ft of financialTransactions) {
		const impact = getBalanceImpact(ft);
		balanceMap.set(ft.contactId, (balanceMap.get(ft.contactId) || 0) + impact);
	}
	for (const contact of mockContacts) {
		const computed = balanceMap.get(contact.id) || 0;
		if (contact.currentBalance !== computed) contact.currentBalance = computed;
	}
}
function getBalanceImpact(t) {
	switch (t.type) {
		case "invoice": return t.amount;
		case "collection": return -t.amount;
		case "advance": return -t.amount;
		case "refund": return -t.amount;
		case "adjustment": return t.direction === "out" ? t.amount : -t.amount;
		case "payout": return t.amount;
		default: return t.direction === "in" ? -t.amount : t.amount;
	}
}
initFinancialTransactions();
require_jsx_runtime();
var AppCtx = (0, import_react.createContext)(null);
function useApplication() {
	const ctx = (0, import_react.useContext)(AppCtx);
	if (!ctx) throw new Error("useApplication must be used within TransactionProvider");
	return ctx;
}
//#endregion
//#region resources/js/features/transactions/useTransactionRecorder.ts
function useTransactionRecorder() {
	const { transactionOrchestrator } = useApplication();
	return { record: (0, import_react.useCallback)((params) => {
		const cart = buildCartState(params.items, params.partyId, params.partyName, params.discount, params.discountPct, params.paymentMethod, parseFloat(params.amountPaid) || params.grandTotal);
		return { receipt: transactionOrchestrator.execute(params.strategy, cart, {
			method: params.paymentMethod,
			amount: parseFloat(params.amountPaid) || params.grandTotal
		}, params.date, params.createdBy).receipt };
	}, [transactionOrchestrator]) };
}
//#endregion
export { partyRequiredRule as a, getSalesSettings as c, posProducts as d, itemsRequiredRule as i, allSales as l, mockContacts as n, validateCart as o, generateInvoiceRef as r, getPurchaseSettings as s, useTransactionRecorder as t, filterPOSProducts as u };
