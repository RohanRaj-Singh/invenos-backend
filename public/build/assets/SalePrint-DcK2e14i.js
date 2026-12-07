import { o as usePage } from "./index.esm-DzyjH29e.js";
import { t as PrintWorkspace } from "./PrintWorkspace-CkdsOiMC.js";
import { n as variantForDocument, t as DocumentBody } from "./DocumentBody-CRJ5xOcK.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as printItemsFor } from "./items-CJfUWRSG.js";
import { t as PrintLayout } from "./PrintLayout-oQjSSH0H.js";
//#region resources/js/Pages/sales/SalePrint.tsx
var import_jsx_runtime = require_jsx_runtime();
function SalePrintPage() {
	const { props } = usePage();
	const { sale, document, profiles } = props;
	const ctx = document;
	const s = sale || {};
	const typeProfiles = profiles ?? [];
	const customer = s.customer || {};
	if (!sale) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "p-8 text-center text-gray-500",
		children: "Sale not found."
	});
	const items = printItemsFor("sale-invoice", s.items || []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrintWorkspace, {
		document: ctx,
		title: ctx?.config?.text?.document_title || ctx?.branding?.document_title || "SALE INVOICE",
		documentNumber: s.invoice_number ?? "",
		partyName: customer.name || s.customer_name,
		date: s.date,
		status: s.payment_status,
		total: s.grand_total || 0,
		outstanding: s.outstanding_balance || 0,
		profiles: typeProfiles,
		profileSwitchUrl: `/sales/${s.id}/print`,
		pdfUrl: `/sales/${s.id}/pdf`,
		pdfFilename: `${s.invoice_number}.pdf`,
		whatsappNumber: customer.whatsapp ?? null,
		alternatePdf: {
			url: `/sales/${s.id}/receipt-pdf`,
			label: "Receipt PDF"
		},
		backUrl: `/sales/${s.id}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrintLayout, {
			document: ctx,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentBody, {
				document: ctx,
				transaction: s,
				items,
				variant: variantForDocument(ctx)
			})
		})
	});
}
//#endregion
export { SalePrintPage as default };
