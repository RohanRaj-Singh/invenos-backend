import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { F as formatDate, j as formatCurrency, ot as Users, p as purchaseBills, v as allSales } from "./app-BKrmeDaw.js";
import { ReportLayout } from "./ReportLayout-CIUPYT5F.js";
import { ReportToolbar } from "./ReportToolbar-4W_SVbnV.js";
import { SummaryCards } from "./SummaryCards-OB7Ee81e.js";
import { ReportTable } from "./ReportTable-kuQoQLGf.js";
import { ReportFilterBar, useReportFilters } from "./ReportFilters-C4dlNcvF.js";
import { creditColumn, debitColumn } from "./helpers-CuboplkC.js";
//#region resources/js/data/reports-data.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function filterByDateRange(items, range) {
	return items.filter((i) => i.date >= range.from && i.date <= range.to);
}
function getPartyStatement(range, partyName, partyType) {
	const rows = [];
	let balance = 0;
	if (!partyType || partyType === "customer") {
		for (const s of filterByDateRange(allSales, range)) if (s.customerName?.toLowerCase().includes(partyName.toLowerCase())) {
			balance += s.grandTotal;
			rows.push({
				date: s.date,
				type: s.invoiceNumber.startsWith("RET-") ? "Sale Return" : "Sale",
				ref: s.invoiceNumber,
				description: `${s.customerName} — ${s.items.length} items`,
				debit: s.invoiceNumber.startsWith("RET-") ? 0 : s.grandTotal,
				credit: s.invoiceNumber.startsWith("RET-") ? s.grandTotal : 0,
				balance
			});
		}
	}
	if (!partyType || partyType === "supplier") {
		for (const b of filterByDateRange(purchaseBills, range)) if (b.supplierName.toLowerCase().includes(partyName.toLowerCase())) {
			balance -= b.totalAmount;
			rows.push({
				date: b.date,
				type: b.invoiceRef.startsWith("PRET-") ? "Purchase Return" : "Purchase",
				ref: b.invoiceRef,
				description: `Purchase from ${b.supplierName}`,
				debit: b.invoiceRef.startsWith("PRET-") ? b.totalAmount : 0,
				credit: b.invoiceRef.startsWith("PRET-") ? 0 : b.totalAmount,
				balance
			});
		}
	}
	rows.sort((a, b) => a.date.localeCompare(b.date));
	return rows;
}
//#endregion
//#region resources/js/Pages/reports/PartyReport.tsx
var import_jsx_runtime = require_jsx_runtime();
function PartyReport() {
	const [partyName, setPartyName] = (0, import_react.useState)("");
	const [partyType, setPartyType] = (0, import_react.useState)("customer");
	const { filters, setFilters, setPreset } = useReportFilters();
	const dateRange = (0, import_react.useMemo)(() => ({
		from: filters.dateFrom,
		to: filters.dateTo
	}), [filters.dateFrom, filters.dateTo]);
	const rows = (0, import_react.useMemo)(() => {
		if (!partyName.trim()) return [];
		return getPartyStatement(dateRange, partyName.trim(), partyType);
	}, [dateRange, partyName]);
	const closingBalance = rows.length > 0 ? rows[rows.length - 1].balance : 0;
	const totalDebit = rows.reduce((s, r) => s + r.debit, 0);
	const totalCredit = rows.reduce((s, r) => s + r.credit, 0);
	const columns = [
		{
			key: "date",
			header: "Date",
			render: (r) => formatDate(r.date),
			sortable: true
		},
		{
			key: "type",
			header: "Type",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: r.type
			}),
			sortable: true
		},
		{
			key: "ref",
			header: "Reference",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
				className: "text-[11px] font-mono bg-muted px-1 py-0.5 rounded",
				children: r.ref
			})
		},
		{
			key: "description",
			header: "Description",
			render: (r) => r.description
		},
		debitColumn((r) => r.debit),
		creditColumn((r) => r.credit),
		{
			key: "balance",
			header: "Balance",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: cn("font-semibold", r.balance >= 0 ? "text-emerald-600" : "text-red-600"),
				children: formatCurrency(r.balance)
			}),
			className: "text-right",
			sortable: true,
			sortValue: (r) => r.balance
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ReportLayout, {
		title: "Party Statement",
		subtitle: "Customer and supplier transaction history with balances",
		icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "size-5 text-primary" }),
		toolbar: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportToolbar, { onPrint: () => window.print() }),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportFilterBar, {
				filters,
				setFilters,
				setPreset
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3 flex-wrap",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5 rounded-lg border border-border p-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setPartyType("customer"),
							className: cn("px-3 py-1.5 text-xs font-medium rounded-md transition-colors", partyType === "customer" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"),
							children: "Customer"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => setPartyType("supplier"),
							className: cn("px-3 py-1.5 text-xs font-medium rounded-md transition-colors", partyType === "supplier" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"),
							children: "Supplier"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: partyName,
						onChange: (e) => setPartyName(e.target.value),
						placeholder: `Enter ${partyType} name...`,
						className: "h-9 px-3 rounded-lg border border-input bg-background text-xs outline-none focus:border-ring w-64"
					}),
					partyName && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs text-muted-foreground",
						children: [rows.length, " transactions"]
					})
				]
			}),
			partyName && rows.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryCards, { cards: [
				{
					label: "Opening Balance",
					value: formatCurrency(0)
				},
				{
					label: "Total Debit",
					value: formatCurrency(totalDebit),
					positive: totalDebit > 0
				},
				{
					label: "Total Credit",
					value: formatCurrency(totalCredit),
					negative: totalCredit > 0
				},
				{
					label: "Closing Balance",
					value: formatCurrency(closingBalance),
					positive: closingBalance >= 0,
					negative: closingBalance < 0
				}
			] }),
			partyName ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportTable, {
				columns,
				data: rows,
				keyExtractor: (r) => `${r.ref}-${r.type}`,
				pageSize: 25,
				emptyMessage: "No transactions found for this party in the selected date range."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "text-center py-16 text-sm text-muted-foreground",
				children: "Enter a customer or supplier name to view their statement."
			})
		]
	});
}
//#endregion
export { PartyReport as default };
