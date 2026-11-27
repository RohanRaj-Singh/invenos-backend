import { r as findUnitByName } from "./units-BZdFbx4p.js";
import { n as calculateRunningBalances } from "./inventory-engine-279k2ru6.js";
//#region resources/js/data/generator.ts
var seed = (s) => () => {
	s = (s * 16807 + 0) % 2147483647;
	return (s - 1) / 2147483646;
};
var rng = seed(42);
function resetRng() {
	rng = seed(42);
}
function rand(min, max) {
	return rng() * (max - min) + min;
}
function randInt(min, max) {
	return Math.floor(rand(min, max + 1));
}
function pick(arr) {
	return arr[randInt(0, arr.length - 1)];
}
function pickN(arr, n) {
	return [...arr].sort(() => rng() - .5).slice(0, n);
}
var NOW = new Date(2026, 5, 22);
function daysAgo(n) {
	const d = new Date(NOW);
	d.setDate(d.getDate() - n);
	return d.toISOString().split("T")[0];
}
function formatDateDisplay(iso) {
	const d = /* @__PURE__ */ new Date(iso + "T00:00:00");
	return `${d.getDate()} ${[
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
}
var productDefs = [
	{
		name: "Amoxil 500mg Capsules",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "AMX",
		baseUnit: "Capsule",
		packaging: [{
			name: "Strip",
			quantity: 10
		}, {
			name: "Carton",
			quantity: 100
		}],
		purchaseCost: 750,
		salePrice: 12,
		description: "Amoxicillin 500mg — broad-spectrum penicillin antibiotic for bacterial infections.",
		supplier: "Pfizer Pharma Pakistan",
		lowStockThreshold: 500
	},
	{
		name: "Panadol Extra 500mg",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "PAN",
		baseUnit: "Tablet",
		packaging: [
			{
				name: "Strip",
				quantity: 10
			},
			{
				name: "Box",
				quantity: 100
			},
			{
				name: "Carton",
				quantity: 1e3
			}
		],
		purchaseCost: 4200,
		salePrice: 7,
		description: "Paracetamol 500mg + caffeine — fast pain relief and fever reducer.",
		supplier: "GSK Consumer Healthcare",
		lowStockThreshold: 1e3
	},
	{
		name: "Brufen 400mg Tablets",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "BRU",
		baseUnit: "Tablet",
		packaging: [{
			name: "Strip",
			quantity: 10
		}, {
			name: "Box",
			quantity: 100
		}],
		purchaseCost: 520,
		salePrice: 8,
		description: "Ibuprofen 400mg — anti-inflammatory for pain, swelling and fever.",
		supplier: "Abbott Laboratories",
		lowStockThreshold: 800
	},
	{
		name: "Risek 20mg Capsules",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "RIS",
		baseUnit: "Capsule",
		packaging: [{
			name: "Strip",
			quantity: 14
		}, {
			name: "Box",
			quantity: 140
		}],
		purchaseCost: 2450,
		salePrice: 18,
		description: "Omeprazole 20mg — for acid reflux, GERD and gastric ulcers.",
		supplier: "Getz Pharma",
		lowStockThreshold: 280
	},
	{
		name: "Glucophage 850mg Metformin",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "GLU",
		baseUnit: "Tablet",
		packaging: [{
			name: "Strip",
			quantity: 10
		}, {
			name: "Box",
			quantity: 50
		}],
		purchaseCost: 1700,
		salePrice: 10,
		description: "Metformin 850mg — first-line therapy for Type 2 diabetes.",
		supplier: "Servier Pakistan",
		lowStockThreshold: 500
	},
	{
		name: "Augmentin 1g Tablets",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "AUG",
		baseUnit: "Tablet",
		packaging: [{
			name: "Strip",
			quantity: 6
		}, {
			name: "Carton",
			quantity: 60
		}],
		purchaseCost: 2460,
		salePrice: 85,
		description: "Co-amoxiclav 1g — broad-spectrum antibiotic for respiratory & UTIs.",
		supplier: "Pfizer Pharma Pakistan",
		lowStockThreshold: 180
	},
	{
		name: "Flagyl 400mg Tablets",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "FLG",
		baseUnit: "Tablet",
		packaging: [{
			name: "Strip",
			quantity: 10
		}, {
			name: "Box",
			quantity: 100
		}],
		purchaseCost: 650,
		salePrice: 10,
		description: "Metronidazole 400mg — for protozoal infections and anaerobic bacteria.",
		supplier: "Aventis Pharma",
		lowStockThreshold: 400
	},
	{
		name: "Ciprofloxacin 500mg",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "CIP",
		baseUnit: "Tablet",
		packaging: [{
			name: "Strip",
			quantity: 10
		}, {
			name: "Box",
			quantity: 100
		}],
		purchaseCost: 1400,
		salePrice: 20,
		description: "Ciprofloxacin 500mg — fluoroquinolone antibiotic for wide range of infections.",
		supplier: "Bayer Pakistan",
		lowStockThreshold: 350
	},
	{
		name: "Lisinopril 10mg Tablets",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "LIS",
		baseUnit: "Tablet",
		packaging: [{
			name: "Strip",
			quantity: 14
		}, {
			name: "Box",
			quantity: 140
		}],
		purchaseCost: 1330,
		salePrice: 11,
		description: "Lisinopril 10mg — ACE inhibitor for hypertension management.",
		supplier: "Highnoon Pharma",
		lowStockThreshold: 280
	},
	{
		name: "Rosuvastatin 10mg",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "ROS",
		baseUnit: "Tablet",
		packaging: [{
			name: "Strip",
			quantity: 14
		}, {
			name: "Box",
			quantity: 140
		}],
		purchaseCost: 2940,
		salePrice: 25,
		description: "Rosuvastatin 10mg — statin for cholesterol management.",
		supplier: "Atco Pharma",
		lowStockThreshold: 280
	},
	{
		name: "Claritin 10mg (Loratadine)",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "CLR",
		baseUnit: "Tablet",
		packaging: [{
			name: "Strip",
			quantity: 10
		}, {
			name: "Box",
			quantity: 100
		}],
		purchaseCost: 850,
		salePrice: 14,
		description: "Loratadine 10mg — non-drowsy antihistamine for allergies.",
		supplier: "Searle Pakistan",
		lowStockThreshold: 300
	},
	{
		name: "Nexium 40mg (Esomeprazole)",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "NEX",
		baseUnit: "Capsule",
		packaging: [{
			name: "Strip",
			quantity: 14
		}, {
			name: "Box",
			quantity: 140
		}],
		purchaseCost: 3640,
		salePrice: 35,
		description: "Esomeprazole 40mg — proton pump inhibitor for severe acid reflux.",
		supplier: "Getz Pharma",
		lowStockThreshold: 210
	},
	{
		name: "Klaricid 500mg (Clarithromycin)",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "KLA",
		baseUnit: "Tablet",
		packaging: [{
			name: "Strip",
			quantity: 10
		}, {
			name: "Box",
			quantity: 100
		}],
		purchaseCost: 3200,
		salePrice: 50,
		description: "Clarithromycin 500mg — macrolide antibiotic for respiratory infections.",
		supplier: "Abbott Laboratories",
		lowStockThreshold: 200
	},
	{
		name: "Ventolin Inhaler 100mcg",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "VEN",
		baseUnit: "Inhaler",
		packaging: [{
			name: "Carton",
			quantity: 12
		}],
		purchaseCost: 3600,
		salePrice: 450,
		description: "Salbutamol 100mcg inhaler — bronchodilator for asthma relief.",
		supplier: "GSK Consumer Healthcare",
		lowStockThreshold: 60
	},
	{
		name: "Calpol 250mg Suspension",
		category: "Medicine",
		industry: "Pharmacy",
		skuPrefix: "CAL",
		baseUnit: "Bottle",
		packaging: [{
			name: "Carton",
			quantity: 24
		}],
		purchaseCost: 4800,
		salePrice: 280,
		description: "Paracetamol 250mg/5ml — childrens fever and pain relief suspension.",
		supplier: "Pfizer Pharma Pakistan",
		lowStockThreshold: 48
	},
	{
		name: "Fair & Lovely Cream 50g",
		category: "Cosmetics",
		industry: "Cosmetics",
		skuPrefix: "FLC",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 24
		}],
		purchaseCost: 3360,
		salePrice: 220,
		description: "Multi-vitamin fairness cream, 50g tube — Pakistans No. 1 beauty cream.",
		supplier: "HUL Pakistan",
		lowStockThreshold: 120
	},
	{
		name: "Ponds White Beauty Cream 50g",
		category: "Cosmetics",
		industry: "Cosmetics",
		skuPrefix: "PND",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 24
		}],
		purchaseCost: 4200,
		salePrice: 290,
		description: "Vitamin C and SPF 15 day cream for glowing skin.",
		supplier: "Unilever Pakistan",
		lowStockThreshold: 96
	},
	{
		name: "Sunsilk Shampoo Black Shine 200ml",
		category: "Cosmetics",
		industry: "Cosmetics",
		skuPrefix: "SUN",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 36
		}],
		purchaseCost: 5400,
		salePrice: 220,
		description: "Sunsilk Black Shine shampoo with keratin + argan oil.",
		supplier: "Unilever Pakistan",
		lowStockThreshold: 180
	},
	{
		name: "Dabur Amla Hair Oil 200ml",
		category: "Cosmetics",
		industry: "Cosmetics",
		skuPrefix: "DAB",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 48
		}],
		purchaseCost: 4800,
		salePrice: 150,
		description: "Pure amla hair oil for strength, growth and reduced hair fall.",
		supplier: "Dabur Pakistan",
		lowStockThreshold: 240
	},
	{
		name: "Vaseline Petroleum Jelly 100ml",
		category: "Cosmetics",
		industry: "Cosmetics",
		skuPrefix: "VAS",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 36
		}],
		purchaseCost: 3240,
		salePrice: 130,
		description: "100% pure petroleum jelly for dry skin and lip care.",
		supplier: "Unilever Pakistan",
		lowStockThreshold: 180
	},
	{
		name: "Fair & Lovely Men Face Wash 100g",
		category: "Cosmetics",
		industry: "Cosmetics",
		skuPrefix: "FLM",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 24
		}],
		purchaseCost: 3600,
		salePrice: 220,
		description: "Oil-control face wash for men with active charcoal.",
		supplier: "HUL Pakistan",
		lowStockThreshold: 96
	},
	{
		name: "Garnier Micellar Water 125ml",
		category: "Skincare",
		industry: "Cosmetics",
		skuPrefix: "GMW",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 24
		}],
		purchaseCost: 6e3,
		salePrice: 350,
		description: "Micellar cleansing water for makeup removal and face cleansing.",
		supplier: "Garnier Pakistan",
		lowStockThreshold: 96
	},
	{
		name: "Neutrogena Sunscreen SPF 50 100ml",
		category: "Skincare",
		industry: "Cosmetics",
		skuPrefix: "NGN",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 12
		}],
		purchaseCost: 5400,
		salePrice: 650,
		description: "Broad spectrum SPF 50 sunscreen, water-resistant for face and body.",
		supplier: "Neutrogena Pakistan",
		lowStockThreshold: 60
	},
	{
		name: "Olay Regenerist Cream 50g",
		category: "Skincare",
		industry: "Cosmetics",
		skuPrefix: "OLY",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 12
		}],
		purchaseCost: 7200,
		salePrice: 850,
		description: "Anti-aging day cream with Vitamin B3 and peptides.",
		supplier: "Procter & Gamble PK",
		lowStockThreshold: 48
	},
	{
		name: "Nivea Body Lotion 400ml",
		category: "Skincare",
		industry: "Cosmetics",
		skuPrefix: "NIV",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 18
		}],
		purchaseCost: 5400,
		salePrice: 450,
		description: "Aloe Vera and Vitamin E body lotion for dry skin.",
		supplier: "Beiersdorf Pakistan",
		lowStockThreshold: 72
	},
	{
		name: "Basmati Rice Premium 1kg",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "BRC",
		baseUnit: "Gram",
		packaging: [{
			name: "1 KG Bag",
			quantity: 1e3
		}, {
			name: "25 KG Bag",
			quantity: 25e3
		}],
		purchaseCost: 3600,
		salePrice: 280,
		description: "Premium Pakistani basmati rice, long grain, 1kg pack.",
		supplier: "National Foods",
		lowStockThreshold: 16e3
	},
	{
		name: "Cooking Oil 5L Tin",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "COL",
		baseUnit: "Liter",
		packaging: [{
			name: "Tin",
			quantity: 5
		}, {
			name: "Carton",
			quantity: 20
		}],
		purchaseCost: 20800,
		salePrice: 420,
		description: "Refined vegetable cooking oil, 5-liter tin.",
		supplier: "Khan & Sons Distributors",
		lowStockThreshold: 100
	},
	{
		name: "Wheat Flour (Atta) 10kg",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "WFL",
		baseUnit: "KG",
		packaging: [{
			name: "Bag",
			quantity: 10
		}, {
			name: "50 KG Bag",
			quantity: 50
		}],
		purchaseCost: 3250,
		salePrice: 85,
		description: "Fine whole wheat flour (chakki atta) 10kg bag.",
		supplier: "Flour Mills Pakistan",
		lowStockThreshold: 80
	},
	{
		name: "Sugar 1kg Packet",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "SGR",
		baseUnit: "KG",
		packaging: [{
			name: "Bag",
			quantity: 50
		}],
		purchaseCost: 4250,
		salePrice: 130,
		description: "Refined white sugar, fine grain, 1kg pack.",
		supplier: "Shakarganj Mills",
		lowStockThreshold: 200
	},
	{
		name: "Tea (Tapal) 200g Packet",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "TPT",
		baseUnit: "Packet",
		packaging: [{
			name: "Carton",
			quantity: 48
		}],
		purchaseCost: 4800,
		salePrice: 150,
		description: "Tapal Family Mixture tea 200g — Pakistans favorite tea.",
		supplier: "Tapal Tea Pakistan",
		lowStockThreshold: 240
	},
	{
		name: "Nestle Milk Pack 1L",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "NMP",
		baseUnit: "Liter",
		packaging: [{
			name: "Carton",
			quantity: 12
		}],
		purchaseCost: 2400,
		salePrice: 280,
		description: "Nestle UHT Whole Milk 1 liter — long-life.",
		supplier: "Nestle Pakistan",
		lowStockThreshold: 120
	},
	{
		name: "Eggs (Tray of 30)",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "EGG",
		baseUnit: "Piece",
		packaging: [{
			name: "Tray",
			quantity: 30
		}, {
			name: "Carton",
			quantity: 360
		}],
		purchaseCost: 10800,
		salePrice: 15,
		description: "Farm-fresh brown eggs, tray of 30.",
		supplier: "Big Bird Farms",
		lowStockThreshold: 360
	},
	{
		name: "Ketchup 800g Bottle",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "KCH",
		baseUnit: "Bottle",
		packaging: [{
			name: "Carton",
			quantity: 24
		}],
		purchaseCost: 4800,
		salePrice: 290,
		description: "National Tomato Ketchup 800g — thick and rich.",
		supplier: "National Foods",
		lowStockThreshold: 120
	},
	{
		name: "Mineral Water 1.5L (6-pack)",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "WTR",
		baseUnit: "Bottle",
		packaging: [{
			name: "Pack",
			quantity: 6
		}, {
			name: "Carton",
			quantity: 24
		}],
		purchaseCost: 3600,
		salePrice: 220,
		description: "Nestle Pure Life mineral water 1.5L, pack of 6 bottles.",
		supplier: "Nestle Pakistan",
		lowStockThreshold: 192
	},
	{
		name: "Biscuits (LU) 200g",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "BSC",
		baseUnit: "Packet",
		packaging: [{
			name: "Carton",
			quantity: 48
		}],
		purchaseCost: 4320,
		salePrice: 130,
		description: "LU Biscuit assorted 200g pack.",
		supplier: "Continental Biscuits",
		lowStockThreshold: 240
	},
	{
		name: "Daal Chana 1kg",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "DAL",
		baseUnit: "Gram",
		packaging: [{
			name: "1 KG Pack",
			quantity: 1e3
		}, {
			name: "25 KG Bag",
			quantity: 25e3
		}],
		purchaseCost: 3600,
		salePrice: 220,
		description: "Premium chana daal (split chickpeas) 1kg — high quality.",
		supplier: "National Foods",
		lowStockThreshold: 12e3
	},
	{
		name: "Ghee 1kg Tin",
		category: "Groceries",
		industry: "Retail",
		skuPrefix: "GHE",
		baseUnit: "KG",
		packaging: [{
			name: "Tin",
			quantity: 1
		}, {
			name: "Carton",
			quantity: 12
		}],
		purchaseCost: 4800,
		salePrice: 580,
		description: "Pure desi ghee, 1kg tin — made from cows milk.",
		supplier: "Shan Foods",
		lowStockThreshold: 24
	},
	{
		name: "Tempered Glass Screen Guard",
		category: "Mobile Accessories",
		industry: "Mobile Shop",
		skuPrefix: "TGP",
		baseUnit: "Piece",
		packaging: [{
			name: "Box",
			quantity: 100
		}],
		purchaseCost: 2500,
		salePrice: 40,
		description: "Universal 9H hardness tempered glass screen protector 0.33mm.",
		supplier: "Accessories World Lahore",
		lowStockThreshold: 500
	},
	{
		name: "USB-C Braided Cable 1m",
		category: "Mobile Accessories",
		industry: "Mobile Shop",
		skuPrefix: "UCC",
		baseUnit: "Piece",
		packaging: [{
			name: "Box",
			quantity: 50
		}],
		purchaseCost: 3e3,
		salePrice: 90,
		description: "Braided USB-C to USB-A fast charging cable 1m, nylon.",
		supplier: "CableKing Pakistan",
		lowStockThreshold: 500
	},
	{
		name: "Earphones 3.5mm Jack",
		category: "Mobile Accessories",
		industry: "Mobile Shop",
		skuPrefix: "EAR",
		baseUnit: "Piece",
		packaging: [{
			name: "Box",
			quantity: 30
		}],
		purchaseCost: 3e3,
		salePrice: 150,
		description: "Wired in-ear earphones with 3.5mm jack and mic.",
		supplier: "Accessories World Lahore",
		lowStockThreshold: 300
	},
	{
		name: "Power Bank 10000mAh",
		category: "Electronics",
		industry: "Mobile Shop",
		skuPrefix: "PBK",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 12
		}],
		purchaseCost: 16800,
		salePrice: 2200,
		description: "Portable power bank 10000mAh, dual USB output, LED indicator.",
		supplier: "PowerTech Pakistan",
		lowStockThreshold: 60
	},
	{
		name: "Wireless Bluetooth Earbuds",
		category: "Electronics",
		industry: "Mobile Shop",
		skuPrefix: "WBE",
		baseUnit: "Piece",
		packaging: [{
			name: "Carton",
			quantity: 20
		}],
		purchaseCost: 15e3,
		salePrice: 1250,
		description: "TWS wireless earbuds Bluetooth 5.3, charging case, 24hr battery.",
		supplier: "TechGadgets Lahore",
		lowStockThreshold: 80
	}
];
var uniqueSuppliers = [...new Set(productDefs.map((p) => p.supplier))];
var businessCustomers = [
	{
		name: "Al-Shifa Traders",
		phone: "042-35761234"
	},
	{
		name: "City Trading Store",
		phone: "042-36889001"
	},
	{
		name: "Ahmad Traders",
		phone: "0300-8245567"
	},
	{
		name: "Beauty World Cosmetics",
		phone: "0311-4567890"
	},
	{
		name: "Mobile Hub Lahore",
		phone: "0301-7890123"
	},
	{
		name: "Khan Supply Store",
		phone: "042-37894561"
	},
	{
		name: "General Store (Shahbaz)",
		phone: "0345-1122334"
	},
	{
		name: "New Lahore Traders",
		phone: "0333-4455667"
	},
	{
		name: "Rashid & Sons Trading",
		phone: "0300-9988776"
	},
	{
		name: "Metro General Store",
		phone: "042-35778899"
	},
	{
		name: "Green Traders",
		phone: "0311-2233445"
	},
	{
		name: "Al-Noor Cosmetics",
		phone: "0346-5678901"
	},
	{
		name: "Sialkot Supply Co.",
		phone: "0301-3456789"
	},
	{
		name: "Bismillah Grocers",
		phone: "0334-7788990"
	},
	{
		name: "Sargodha Distributors",
		phone: "0300-5566778"
	}
];
function generateProducts() {
	resetRng();
	return productDefs.map((def, i) => {
		const stockIdx = i % 5;
		let baseStock;
		let status;
		const lt = def.lowStockThreshold;
		if (stockIdx === 0) {
			baseStock = 0;
			status = "out-of-stock";
		} else if (stockIdx === 1) {
			baseStock = randInt(1, Math.max(1, lt - 1));
			status = "low-stock";
		} else {
			baseStock = randInt(lt * 2, lt * 4);
			status = "in-stock";
		}
		const baseUnitId = findUnitByName(def.baseUnit)?.id || "piece";
		const largestQty = def.packaging.reduce((m, p) => Math.max(m, p.quantity), 0);
		const packaging = def.packaging.map((p) => ({
			name: p.name,
			quantity: p.quantity,
			purchasePrice: Math.round(def.purchaseCost * (p.quantity / largestQty)),
			salePrice: Math.round(def.salePrice * p.quantity)
		}));
		const sellingUnits = def.packaging.map((p, idx) => ({
			id: `su-${String(i + 1).padStart(3, "0")}-${idx}`,
			name: p.name,
			unitId: baseUnitId,
			quantity: p.quantity,
			salePrice: Math.round(def.salePrice * p.quantity),
			isDefault: idx === 0
		}));
		const largestPkg = def.packaging.reduce((max, p) => p.quantity > max.quantity ? p : max, def.packaging[0]);
		const purchaseConfig = {
			unitId: baseUnitId,
			quantity: largestPkg.quantity,
			cost: def.purchaseCost,
			name: largestPkg.name
		};
		return {
			id: `prod-${String(i + 1).padStart(3, "0")}`,
			name: def.name,
			sku: `${def.skuPrefix}-${String(i + 1).padStart(3, "0")}`,
			barcode: `8901${String(i + 1).padStart(9, "0")}`,
			category: def.category,
			description: def.description,
			trackInventory: true,
			baseUnitId,
			purchaseConfig,
			sellingUnits,
			baseUnit: def.baseUnit,
			packaging,
			stockQuantity: baseStock,
			lowStockThreshold: lt,
			status,
			createdAt: daysAgo(randInt(90, 540)),
			updatedAt: daysAgo(randInt(0, 7)),
			supplier: def.supplier,
			location: pick([
				"Shelf A-1",
				"Shelf A-2",
				"Shelf A-3",
				"Shelf B-1",
				"Shelf B-2",
				"Shelf C-1",
				"Shelf C-2",
				"Shelf D-1",
				"Shelf D-2",
				"Shelf E-1",
				"Shelf E-2",
				"Store Back",
				"Store Room",
				"Display Front"
			])
		};
	});
}
function generateCategories(products) {
	const catMap = /* @__PURE__ */ new Map();
	products.forEach((p) => {
		const e = catMap.get(p.category) || {
			count: 0,
			industry: ""
		};
		e.count++;
		catMap.set(p.category, e);
		const def = productDefs.find((d) => d.category === p.category);
		if (def) e.industry = def.industry;
	});
	return Array.from(catMap.entries()).map(([name, data], i) => ({
		id: `cat-${i + 1}`,
		name,
		productCount: data.count,
		industry: data.industry
	}));
}
function generateSales(products) {
	resetRng();
	const sales = [];
	let saleIdx = 0;
	const inStockProducts = products.filter((p) => p.status !== "out-of-stock");
	for (let day = 0; day < 30; day++) {
		const date = daysAgo(day);
		const salesToday = randInt(3, 8);
		for (let s = 0; s < salesToday; s++) {
			saleIdx++;
			const invoiceNum = `INV-${String(1e3 + saleIdx)}`;
			const source = rng() < .8 ? "pos" : "manual";
			const itemCount = randInt(1, 5);
			const items = [];
			let subtotal = 0;
			for (let i = 0; i < itemCount; i++) {
				const prod = pick(inStockProducts);
				const pkg = prod.packaging.length > 0 ? prod.packaging.reduce((a, b) => a.quantity < b.quantity ? a : b) : null;
				if (!pkg) continue;
				const qty = randInt(1, 10);
				const total = qty * pkg.salePrice;
				subtotal += total;
				items.push({
					id: `sli-${saleIdx}-${i}`,
					productId: prod.id,
					name: prod.name,
					packagingName: pkg.name,
					packagingQuantity: qty,
					baseUnitQuantity: pkg.quantity,
					baseQuantity: qty * pkg.quantity,
					unitPrice: pkg.salePrice,
					total,
					category: prod.category
				});
			}
			const discount = randInt(0, 2) === 0 ? 0 : Math.round(subtotal * rand(.02, .08));
			const grandTotal = subtotal - discount;
			const paymentStatusRoll = rng();
			let amountPaid = 0;
			let paymentStatus = "unpaid";
			if (source === "pos") if (paymentStatusRoll < .85) {
				amountPaid = grandTotal;
				paymentStatus = "paid";
			} else {
				amountPaid = Math.round(grandTotal * .5);
				paymentStatus = "partial";
			}
			else if (paymentStatusRoll < .7) {
				amountPaid = grandTotal;
				paymentStatus = "paid";
			} else {
				amountPaid = 0;
				paymentStatus = "unpaid";
			}
			const sale = {
				id: `sal-${String(saleIdx).padStart(3, "0")}`,
				invoiceNumber: invoiceNum,
				source,
				date,
				items,
				subtotal,
				discount,
				grandTotal,
				amountPaid,
				outstandingBalance: grandTotal - amountPaid,
				paymentStatus,
				createdBy: "Store Manager"
			};
			sale.customerName = pick(businessCustomers).name;
			sales.push(sale);
		}
	}
	return sales;
}
function generatePayments(allSales) {
	resetRng();
	const payments = [];
	let payIdx = 0;
	allSales.filter((s) => s.paymentStatus !== "paid").slice(0, 40).forEach((sale) => {
		const paymentCount = sale.amountPaid > 0 ? randInt(0, 1) : randInt(1, 2);
		for (let p = 0; p < paymentCount; p++) {
			payIdx++;
			const paymentAmount = Math.round(sale.outstandingBalance / (paymentCount - p));
			payments.push({
				id: `pay-${String(payIdx).padStart(3, "0")}`,
				saleId: sale.id,
				date: daysAgo(randInt(0, 5)),
				amount: paymentAmount,
				method: pick([
					"cash",
					"cash",
					"cash",
					"card",
					"transfer"
				]),
				reference: `PMT-${String(500 + payIdx)}`
			});
		}
	});
	allSales.filter((s) => s.paymentStatus === "paid").slice(0, 30).forEach((sale) => {
		payIdx++;
		payments.push({
			id: `pay-${String(payIdx).padStart(3, "0")}`,
			saleId: sale.id,
			date: sale.date,
			amount: sale.grandTotal,
			method: pick([
				"cash",
				"cash",
				"card",
				"transfer"
			]),
			reference: `PMT-${String(500 + payIdx)}`
		});
	});
	return payments;
}
function generatePurchases(products) {
	resetRng();
	const purchases = [];
	let purIdx = 0;
	for (let day = 0; day < 30; day++) {
		const date = daysAgo(day);
		for (let p = 0; p < randInt(2, 4); p++) {
			purIdx++;
			const product = pick(products);
			const qty = randInt(1, 20);
			const defaultPkg = product.packaging.length > 0 ? product.packaging.reduce((a, b) => a.quantity > b.quantity ? a : b) : null;
			const pkgName = defaultPkg?.name || product.baseUnit;
			const pkgQty = defaultPkg?.quantity || 1;
			const unitCost = defaultPkg?.purchasePrice || 0;
			purchases.push({
				id: `pur-${String(purIdx).padStart(3, "0")}`,
				productId: product.id,
				date,
				supplier: pick(uniqueSuppliers),
				packagingName: pkgName,
				packagingQuantity: qty,
				quantity: qty * pkgQty,
				unitCost,
				totalCost: qty * unitCost,
				invoiceRef: `PUR-${String(200 + purIdx)}`,
				status: pick([
					"received",
					"received",
					"received",
					"pending"
				])
			});
		}
	}
	return purchases;
}
function generateTransactions(products, allSales, purchases) {
	const txns = [];
	let txnIdx = 0;
	allSales.slice(0, 60).forEach((sale) => {
		sale.items.forEach((item) => {
			txnIdx++;
			const baseUnit = products.find((p) => p.id === item.productId)?.baseUnit || "units";
			txns.push({
				id: `txn-${String(txnIdx).padStart(3, "0")}`,
				productId: item.productId,
				type: "sale",
				quantity: -item.baseQuantity,
				unit: baseUnit,
				packagingName: item.packagingName,
				packagingQuantity: item.packagingQuantity,
				date: sale.date,
				reference: sale.invoiceNumber,
				notes: `Sale to ${sale.customerName || "Walk-in customer"}`,
				user: pick([
					"Store Manager",
					"Staff",
					"Cashier"
				]),
				runningBalance: 0
			});
		});
	});
	purchases.slice(0, 30).forEach((pur) => {
		txnIdx++;
		const baseUnit = products.find((p) => p.id === pur.productId)?.baseUnit || "units";
		txns.push({
			id: `txn-${String(txnIdx).padStart(3, "0")}`,
			productId: pur.productId,
			type: "purchase",
			quantity: pur.quantity,
			unit: baseUnit,
			packagingName: pur.packagingName,
			packagingQuantity: pur.packagingQuantity,
			date: pur.date,
			reference: pur.invoiceRef,
			notes: `Purchase from ${pur.supplier}`,
			user: pick(["Store Manager", "Store Manager"]),
			runningBalance: 0
		});
	});
	pickN(products.filter((p) => p.status !== "out-of-stock"), 15).forEach((prod) => {
		txnIdx++;
		const qty = -randInt(5, 50);
		txns.push({
			id: `txn-${String(txnIdx).padStart(3, "0")}`,
			productId: prod.id,
			type: "damage",
			quantity: qty,
			unit: prod.baseUnit,
			packagingName: prod.baseUnit,
			packagingQuantity: Math.abs(qty),
			date: daysAgo(randInt(0, 25)),
			reference: `DAM-${String(300 + txnIdx)}`,
			notes: pick([
				"Damaged during handling",
				"Expired stock removed",
				"Damaged in transit",
				"Shelf damage write-off"
			]),
			user: pick(["Store Manager", "Staff"]),
			runningBalance: 0
		});
	});
	pickN(products.filter((p) => ["Groceries", "Cosmetics"].includes(p.category)), 10).forEach((prod) => {
		txnIdx++;
		const qty = -randInt(10, 200);
		txns.push({
			id: `txn-${String(txnIdx).padStart(3, "0")}`,
			productId: prod.id,
			type: "consumption",
			quantity: qty,
			unit: prod.baseUnit,
			packagingName: prod.baseUnit,
			packagingQuantity: Math.abs(qty),
			date: daysAgo(randInt(1, 20)),
			reference: `CONS-${String(400 + txnIdx)}`,
			notes: pick([
				"Staff usage",
				"Store consumption",
				"Sample given to customer",
				"Quality testing"
			]),
			user: pick(["Store Manager", "Store Manager"]),
			runningBalance: 0
		});
	});
	pickN(products, 8).forEach((prod) => {
		txnIdx++;
		const qty = randInt(2, 20);
		txns.push({
			id: `txn-${String(txnIdx).padStart(3, "0")}`,
			productId: prod.id,
			type: "return",
			quantity: qty,
			unit: prod.baseUnit,
			packagingName: prod.baseUnit,
			packagingQuantity: qty,
			date: daysAgo(randInt(1, 15)),
			reference: `RET-${String(500 + txnIdx)}`,
			notes: pick([
				"Customer returned — unopened",
				"Supplier credit note",
				"Defective item replaced"
			]),
			user: pick(["Cashier", "Store Manager"]),
			runningBalance: 0
		});
	});
	pickN(products, 6).forEach((prod) => {
		txnIdx++;
		const qty = rng() > .5 ? randInt(5, 30) : -randInt(5, 30);
		txns.push({
			id: `txn-${String(txnIdx).padStart(3, "0")}`,
			productId: prod.id,
			type: "adjustment",
			quantity: qty,
			unit: prod.baseUnit,
			packagingName: prod.baseUnit,
			packagingQuantity: Math.abs(qty),
			date: daysAgo(randInt(5, 28)),
			reference: `ADJ-${String(600 + txnIdx)}`,
			notes: pick([
				"Inventory count correction",
				"System reconciliation",
				"Stock take adjustment"
			]),
			user: pick(["Store Manager", "Store Manager"]),
			runningBalance: 0
		});
	});
	return txns;
}
function generateDashboardStats(products, allSales) {
	const today = daysAgo(0);
	const yesterday = daysAgo(1);
	const todaySales = allSales.filter((s) => s.date === today && !s.invoiceNumber.startsWith("RET-"));
	const todaySaleReturns = allSales.filter((s) => s.date === today && s.invoiceNumber.startsWith("RET-"));
	const yestSales = allSales.filter((s) => s.date === yesterday && !s.invoiceNumber.startsWith("RET-"));
	const todayRev = todaySales.reduce((sum, s) => sum + s.grandTotal, 0);
	const todayReturnRev = todaySaleReturns.reduce((sum, s) => sum + s.grandTotal, 0);
	const yestRev = yestSales.reduce((sum, s) => sum + s.grandTotal, 0);
	const netSales = todayRev - todayReturnRev;
	const salesTrend = yestRev > 0 ? Math.round((todayRev - yestRev) / yestRev * 100) : 12;
	const lowStockItems = products.filter((p) => p.status === "low-stock" || p.status === "out-of-stock").length;
	const stockValue = products.reduce((sum, p) => {
		if (p.packaging.length === 0) return sum + 0;
		const avgCost = p.packaging.reduce((s, pkg) => s + pkg.purchasePrice / pkg.quantity, 0) / p.packaging.length;
		return sum + p.stockQuantity * avgCost;
	}, 0);
	const pendingPayments = allSales.reduce((sum, s) => sum + s.outstandingBalance, 0);
	const todayPurchases = 0;
	const todayPurchaseReturns = 0;
	return {
		todaySales: todayRev,
		todaySaleReturns: todayReturnRev,
		netSales,
		todayPurchases,
		todayPurchaseReturns,
		netPurchases: todayPurchases - todayPurchaseReturns,
		pendingPayments,
		stockValue,
		lowStockItems,
		salesTrend,
		paymentsTrend: -randInt(2, 12),
		refundsIssued: todayReturnRev,
		refundsReceived: todayPurchaseReturns,
		todayExpenses: 0,
		thisMonthExpenses: 0,
		totalExpenses: 0
	};
}
function daysAgoToHuman(dayOffset) {
	if (dayOffset === 0) return "Just now";
	if (dayOffset === 1) return "Yesterday";
	if (dayOffset < 7) return `${dayOffset} days ago`;
	if (dayOffset < 30) return `${Math.floor(dayOffset / 7)} week${Math.floor(dayOffset / 7) > 1 ? "s" : ""} ago`;
	return formatDateDisplay(daysAgo(dayOffset));
}
function generateRecentActivity(allSales) {
	const saleOnly = allSales.filter((s) => !s.invoiceNumber.startsWith("RET-"));
	const returns = allSales.filter((s) => s.invoiceNumber.startsWith("RET-"));
	const recent = saleOnly.slice(0, 5);
	const recentReturns = returns.slice(0, 3);
	const saleEvents = recent.map((sale, i) => {
		const daysOff = Math.floor((NOW.getTime() - (/* @__PURE__ */ new Date(sale.date + "T00:00:00")).getTime()) / (1e3 * 60 * 60 * 24));
		const customerLabel = sale.customerName || "Customer";
		return {
			id: `act-${i + 1}`,
			type: i % 3 === 0 ? "payment" : i % 4 === 0 ? "purchase" : "sale",
			title: i % 3 === 0 ? "Payment Received" : i % 4 === 0 ? "Purchase Recorded" : "Sale Created",
			description: i % 3 === 0 ? `Payment for ${sale.invoiceNumber}` : i % 4 === 0 ? `New stock received for inventory` : `Sale to ${customerLabel} — ${sale.items.length} items`,
			timeAgo: daysAgoToHuman(daysOff),
			timestamp: /* @__PURE__ */ new Date(sale.date + "T10:00:00"),
			amount: sale.grandTotal
		};
	});
	const returnEvents = recentReturns.map((ret, i) => {
		const daysOff = Math.floor((NOW.getTime() - (/* @__PURE__ */ new Date(ret.date + "T00:00:00")).getTime()) / (1e3 * 60 * 60 * 24));
		return {
			id: `act-ret-${i + 1}`,
			type: "return",
			title: "Sale Return Recorded",
			description: `Return ${ret.invoiceNumber} — ${ret.items.length} item${ret.items.length !== 1 ? "s" : ""} returned`,
			timeAgo: daysAgoToHuman(daysOff),
			timestamp: /* @__PURE__ */ new Date(ret.date + "T14:00:00"),
			amount: ret.grandTotal
		};
	});
	return [...saleEvents, ...returnEvents].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, 8);
}
function generatePOSCustomers() {
	return [{
		id: "cust-0",
		name: "Walk-in Customer",
		phone: ""
	}, ...businessCustomers.slice(0, 10).map((c, i) => ({
		id: `cust-${i + 1}`,
		name: c.name,
		phone: c.phone
	}))];
}
function generateSaleSummaries(allSales) {
	return allSales.map((s) => ({
		id: s.id,
		invoiceNumber: s.invoiceNumber,
		source: s.source,
		date: s.date,
		customerId: s.customerId,
		customerName: s.customerName,
		itemCount: s.items.length,
		grandTotal: s.grandTotal,
		amountPaid: s.amountPaid,
		outstandingBalance: s.outstandingBalance,
		paymentStatus: s.paymentStatus
	}));
}
var generatedProducts = generateProducts();
var generatedCategories = generateCategories(generatedProducts);
var generatedSales = generateSales(generatedProducts);
var generatedPurchases = generatePurchases(generatedProducts);
var generatedPayments = generatePayments(generatedSales);
var generatedTransactions = generateTransactions(generatedProducts, generatedSales, generatedPurchases);
generateDashboardStats(generatedProducts, generatedSales);
generateRecentActivity(generatedSales);
generatePOSCustomers();
generateSaleSummaries(generatedSales);
//#endregion
//#region resources/js/data/inventory.ts
var categories = generatedCategories;
var mockProducts = generatedProducts;
mockProducts.push({
	id: "test-powder",
	name: "Herbal Powder (Test)",
	sku: "TST-POW-001",
	barcode: "8901000001",
	category: "Groceries",
	description: "Fine herbal powder sold by weight",
	trackInventory: true,
	baseUnit: "KG",
	baseUnitId: "kg",
	packaging: [{
		name: "KG",
		quantity: 1,
		purchasePrice: 800,
		salePrice: 0
	}],
	stockQuantity: 5e3,
	lowStockThreshold: 200,
	status: "in-stock",
	createdAt: "2026-07-01",
	updatedAt: "2026-07-01",
	sellingUnits: [
		{
			id: "su-pow-50g",
			name: "50g Pack",
			unitId: "kg",
			quantity: .05,
			salePrice: 100,
			isDefault: false
		},
		{
			id: "su-pow-100g",
			name: "100g Pack",
			unitId: "kg",
			quantity: .1,
			salePrice: 180,
			isDefault: false
		},
		{
			id: "su-pow-250g",
			name: "250g Pack",
			unitId: "kg",
			quantity: .25,
			salePrice: 400,
			isDefault: false
		},
		{
			id: "su-pow-500g",
			name: "500g Pack",
			unitId: "kg",
			quantity: .5,
			salePrice: 700,
			isDefault: false
		},
		{
			id: "su-pow-1kg",
			name: "1 KG",
			unitId: "kg",
			quantity: 1,
			salePrice: 1200,
			isDefault: true
		}
	],
	purchaseConfig: {
		unitId: "kg",
		quantity: 1,
		cost: 800
	}
}, {
	id: "test-oil",
	name: "Cooking Oil (Test)",
	sku: "TST-OIL-001",
	barcode: "8901000002",
	category: "Groceries",
	description: "Refined cooking oil sold by volume",
	trackInventory: true,
	baseUnit: "Liter",
	baseUnitId: "liter",
	packaging: [{
		name: "Liter",
		quantity: 1,
		purchasePrice: 400,
		salePrice: 0
	}],
	stockQuantity: 2e3,
	lowStockThreshold: 100,
	status: "in-stock",
	createdAt: "2026-07-01",
	updatedAt: "2026-07-01",
	sellingUnits: [
		{
			id: "su-oil-100ml",
			name: "100ml Bottle",
			unitId: "liter",
			quantity: .1,
			salePrice: 60,
			isDefault: false
		},
		{
			id: "su-oil-250ml",
			name: "250ml Bottle",
			unitId: "liter",
			quantity: .25,
			salePrice: 140,
			isDefault: false
		},
		{
			id: "su-oil-500ml",
			name: "500ml Bottle",
			unitId: "liter",
			quantity: .5,
			salePrice: 250,
			isDefault: false
		},
		{
			id: "su-oil-1l",
			name: "1 Liter",
			unitId: "liter",
			quantity: 1,
			salePrice: 450,
			isDefault: true
		}
	],
	purchaseConfig: {
		unitId: "liter",
		quantity: 1,
		cost: 400
	}
}, {
	id: "test-fabric",
	name: "Cotton Fabric (Test)",
	sku: "TST-FAB-001",
	barcode: "8901000003",
	category: "Groceries",
	description: "Cotton fabric sold by length",
	trackInventory: true,
	baseUnit: "Meter",
	baseUnitId: "meter",
	packaging: [{
		name: "Meter",
		quantity: 1,
		purchasePrice: 150,
		salePrice: 0
	}],
	stockQuantity: 1e4,
	lowStockThreshold: 100,
	status: "in-stock",
	createdAt: "2026-07-01",
	updatedAt: "2026-07-01",
	sellingUnits: [
		{
			id: "su-fab-1m",
			name: "1 Meter",
			unitId: "meter",
			quantity: 1,
			salePrice: 250,
			isDefault: true
		},
		{
			id: "su-fab-2m",
			name: "2 Meters",
			unitId: "meter",
			quantity: 2,
			salePrice: 480,
			isDefault: false
		},
		{
			id: "su-fab-5m",
			name: "5 Meters",
			unitId: "meter",
			quantity: 5,
			salePrice: 1100,
			isDefault: false
		},
		{
			id: "su-fab-10m",
			name: "10 Meters",
			unitId: "meter",
			quantity: 10,
			salePrice: 2e3,
			isDefault: false
		}
	],
	purchaseConfig: {
		unitId: "meter",
		quantity: 1,
		cost: 150
	}
});
calculateRunningBalances(generatedTransactions);
//#endregion
export { generatedSales as i, mockProducts as n, generatedPayments as r, categories as t };
