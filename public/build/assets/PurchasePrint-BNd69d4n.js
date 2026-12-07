import { o as usePage } from "./index.esm-DzyjH29e.js";
import { t as PrintWorkspace } from "./PrintWorkspace-CkdsOiMC.js";
import { t as DocumentBody } from "./DocumentBody-CRJ5xOcK.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as printItemsFor } from "./items-CJfUWRSG.js";
import { t as PrintLayout } from "./PrintLayout-oQjSSH0H.js";
//#region resources/js/Pages/purchases/PurchasePrint.tsx
var import_jsx_runtime = require_jsx_runtime();
function PurchasePrintPage() {
	const { props } = usePage();
	const { purchase, document, profiles } = props;
	const ctx = document;
	const p = purchase || {};
	const typeProfiles = profiles ?? [];
	const supplier = p.supplier || {};
	if (!purchase) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "p-8 text-center text-gray-500",
		children: "Purchase not found."
	});
	const items = printItemsFor("purchase-bill", p.items || []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrintWorkspace, {
		document: ctx,
		title: ctx?.config?.text?.document_title || ctx?.branding?.document_title || "PURCHASE BILL",
		documentNumber: p.invoice_ref ?? "",
		partyName: supplier.name || p.supplier_name,
		date: p.date,
		status: p.payment_status,
		total: p.total_amount || 0,
		outstanding: p.outstanding_balance || 0,
		profiles: typeProfiles,
		profileSwitchUrl: `/purchases/${p.id}/print`,
		pdfUrl: `/purchases/${p.id}/pdf`,
		pdfFilename: `${p.invoice_ref}.pdf`,
		whatsappNumber: supplier.whatsapp ?? null,
		backUrl: `/purchases/${p.id}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrintLayout, {
			document: ctx,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentBody, {
				document: ctx,
				transaction: p,
				items,
				variant: "purchase"
			})
		})
	});
}
//#endregion
export { PurchasePrintPage as default };
