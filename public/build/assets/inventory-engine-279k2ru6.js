//#region resources/js/lib/inventory-engine.ts
function calculateRunningBalances(txns) {
	const sorted = [...txns].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
	let balance = 0;
	return sorted.map((t) => {
		balance += t.quantity;
		return {
			...t,
			runningBalance: balance
		};
	});
}
function sortTransactionsByDateDesc(txns) {
	return [...txns].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}
function groupTransactionsByDate(txns) {
	const groups = /* @__PURE__ */ new Map();
	for (const txn of sortTransactionsByDateDesc(txns)) {
		const existing = groups.get(txn.date) || [];
		existing.push(txn);
		groups.set(txn.date, existing);
	}
	return groups;
}
var TRANSACTION_CONFIG = {
	purchase: {
		label: "Purchase",
		color: "text-blue-600 dark:text-blue-400",
		bgClass: "bg-blue-50 dark:bg-blue-500/10",
		inflow: true
	},
	sale: {
		label: "Sale",
		color: "text-emerald-600 dark:text-emerald-400",
		bgClass: "bg-emerald-50 dark:bg-emerald-500/10",
		inflow: false
	},
	return: {
		label: "Return",
		color: "text-purple-600 dark:text-purple-400",
		bgClass: "bg-purple-50 dark:bg-purple-500/10",
		inflow: true
	},
	adjustment: {
		label: "Adjustment",
		color: "text-amber-600 dark:text-amber-400",
		bgClass: "bg-amber-50 dark:bg-amber-500/10",
		inflow: false
	},
	damage: {
		label: "Damage",
		color: "text-red-600 dark:text-red-400",
		bgClass: "bg-red-50 dark:bg-red-500/10",
		inflow: false
	},
	consumption: {
		label: "Consumption",
		color: "text-orange-600 dark:text-orange-400",
		bgClass: "bg-orange-50 dark:bg-orange-500/10",
		inflow: false
	},
	transfer: {
		label: "Transfer",
		color: "text-cyan-600 dark:text-cyan-400",
		bgClass: "bg-cyan-50 dark:bg-cyan-500/10",
		inflow: false
	}
};
//#endregion
export { calculateRunningBalances as n, groupTransactionsByDate as r, TRANSACTION_CONFIG as t };
