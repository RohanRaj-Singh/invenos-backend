import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { ReportLayout } from "./ReportLayout-DfBOVIj-.js";
import { ReportToolbar } from "./ReportToolbar-DsFOSD_y.js";
import { SummaryCards } from "./SummaryCards-EVWPsX3t.js";
import { ReportTable } from "./ReportTable-Bq0ShaVG.js";
import { ReportFilterBar, useReportFilters } from "./ReportFilters-C4dlNcvF.js";
//#region resources/js/Pages/reports/TabularReportPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function createTabularReport(config) {
	return function ReportPage() {
		const { filters, setFilters, setPreset, dateRange } = useReportFilters();
		const data = (0, import_react.useMemo)(() => config.getData(dateRange), [dateRange]);
		const cards = (0, import_react.useMemo)(() => config.summaryCards(data, dateRange), [data, dateRange]);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ReportLayout, {
			title: config.title,
			subtitle: config.subtitle,
			icon: config.icon,
			toolbar: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportToolbar, { onPrint: () => window.print() }),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportFilterBar, {
					filters,
					setFilters,
					setPreset,
					showPaymentMethod: config.showPaymentMethod
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryCards, { cards }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportTable, {
					columns: config.columns,
					data,
					keyExtractor: config.keyExtractor,
					pageSize: 25,
					searchable: config.searchable,
					searchPlaceholder: config.searchPlaceholder,
					onSearch: config.onSearch,
					emptyMessage: config.emptyMessage
				})
			]
		});
	};
}
//#endregion
export { createTabularReport };
