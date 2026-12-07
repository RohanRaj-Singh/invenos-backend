import { o as usePage } from "./index.esm-DzyjH29e.js";
import { t as PrintWorkspace } from "./PrintWorkspace-CkdsOiMC.js";
import { t as DocumentBody } from "./DocumentBody-CRJ5xOcK.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as printItemsFor } from "./items-CJfUWRSG.js";
import { t as PrintLayout } from "./PrintLayout-oQjSSH0H.js";
//#region resources/js/Pages/returns/ReturnPrint.tsx
var import_jsx_runtime = require_jsx_runtime();
/**
* A sales or purchase return's print surface.
*
* Both return families share this page: the record's own type decides the
* labels (customer credit note vs supplier debit note), and the type's print
* profile decides the paper and the visibility settings.
*/
function ReturnPrintPage() {
	const { props } = usePage();
	const { return: raw, document, profiles } = props;
	const ctx = document;
	const r = raw || {};
	const typeProfiles = profiles ?? [];
	if (!raw) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "p-8 text-center text-gray-500",
		children: "Return not found."
	});
	const isSale = String(r.type).toUpperCase() === "SALE";
	const fallbackTitle = isSale ? "SALES RETURN" : "PURCHASE RETURN";
	const title = ctx?.config?.text?.document_title || ctx?.branding?.document_title || fallbackTitle;
	const party = r.contact || {};
	const items = printItemsFor(isSale ? "sale-return" : "purchase-return", r.items || []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrintWorkspace, {
		document: ctx,
		title,
		documentNumber: r.return_number ?? "",
		partyName: party.name,
		date: r.return_date ?? r.date,
		status: r.status,
		total: r.grand_total || 0,
		outstanding: 0,
		profiles: typeProfiles,
		profileSwitchUrl: `/returns/${r.id}/print`,
		pdfUrl: `/returns/${r.id}/pdf`,
		pdfFilename: `${r.return_number}.pdf`,
		backUrl: `/returns/${r.id}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrintLayout, {
			document: ctx,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentBody, {
				document: ctx,
				transaction: r,
				items,
				variant: "return"
			})
		})
	});
}
//#endregion
export { ReturnPrintPage as default };
