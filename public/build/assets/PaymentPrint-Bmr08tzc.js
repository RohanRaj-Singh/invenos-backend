import { o as usePage } from "./index.esm-DzyjH29e.js";
import { t as PrintWorkspace } from "./PrintWorkspace-CkdsOiMC.js";
import { t as DocumentBody } from "./DocumentBody-CRJ5xOcK.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as PrintLayout } from "./PrintLayout-oQjSSH0H.js";
//#region resources/js/Pages/payments/PaymentPrint.tsx
var import_jsx_runtime = require_jsx_runtime();
function PaymentPrintPage() {
	const { props } = usePage();
	const { payment, document, profiles } = props;
	const ctx = document;
	const p = payment || {};
	const typeProfiles = profiles ?? [];
	if (!payment) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "p-8 text-center text-gray-500",
		children: "Payment not found."
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrintWorkspace, {
		document: ctx,
		title: p.direction === "in" ? "PAYMENT RECEIPT" : "PAYMENT VOUCHER",
		documentNumber: p.reference ?? "",
		partyName: p.contact?.name,
		date: p.date,
		status: p.direction === "in" ? "Money in" : "Money out",
		total: p.amount || 0,
		outstanding: 0,
		profiles: typeProfiles,
		profileSwitchUrl: `/payments/print/receipt/${p.id}`,
		pdfUrl: `/payments/${p.id}/pdf`,
		pdfFilename: `${p.reference}.pdf`,
		backUrl: "/payments",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrintLayout, {
			document: ctx,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentBody, {
				document: ctx,
				transaction: p,
				items: [],
				variant: "payment"
			})
		})
	});
}
//#endregion
export { PaymentPrintPage as default };
