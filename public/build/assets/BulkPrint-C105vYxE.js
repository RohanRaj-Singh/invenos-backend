import { o as usePage } from "./index.esm-DzyjH29e.js";
import { n as variantForDocument, t as DocumentBody } from "./DocumentBody-CRJ5xOcK.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as printItemsFor } from "./items-CJfUWRSG.js";
import { t as PrintLayout } from "./PrintLayout-oQjSSH0H.js";
import { t as BatchPrintView } from "./BatchPrintView-DaVVTyXr.js";
//#region resources/js/Pages/sales/BulkPrint.tsx
var import_jsx_runtime = require_jsx_runtime();
function SalesBulkPrintPage() {
	const { props } = usePage();
	const { documents = [], preview, document, profiles = [], ids = [], total = 0, pdfEndpoint, backUrl } = props;
	const ctx = document;
	const first = preview || {};
	const items = printItemsFor("sale-invoice", first.items || []);
	const selectedIds = ids.map(Number);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BatchPrintView, {
		document: ctx,
		title: selectedIds.length === 1 ? "Sales invoice" : "Sales invoices",
		documents: documents.map((doc) => ({
			id: Number(doc.id),
			label: `${doc.number} · ${doc.party ?? "Walk-in Customer"}`,
			total: Number(doc.total ?? 0)
		})),
		ids: selectedIds,
		total: Number(total),
		profiles,
		profileSwitchUrl: "/sales/bulk/print",
		pdfEndpoint: pdfEndpoint ?? "/sales/bulk/pdf",
		filename: `invoices-${selectedIds.length}.pdf`,
		backUrl: backUrl ?? "/sales",
		previewLabel: first.invoice_number,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrintLayout, {
			document: ctx,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentBody, {
				document: ctx,
				transaction: first,
				items,
				variant: variantForDocument(ctx)
			})
		})
	});
}
//#endregion
export { SalesBulkPrintPage as default };
