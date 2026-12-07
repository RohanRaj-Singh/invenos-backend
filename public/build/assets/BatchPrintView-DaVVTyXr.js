import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { t as axios } from "./axios-BBM3yIie.js";
import { t as PrintWorkspace } from "./PrintWorkspace-CkdsOiMC.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { I as toast, t as formatCurrency } from "./app-FcS__GHb.js";
import { n as shareInvoiceFile } from "./share-invoice-UuywQbJu.js";
//#region resources/js/lib/open-pdf.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
/** Fetch a PDF that must be requested with a POST body (a selected id set). */
async function fetchPdfPost(url, ids, profileId) {
	return (await axios.post(url, profileId ? {
		ids,
		profile_id: profileId
	} : { ids }, { responseType: "blob" })).data;
}
/** Open a PDF blob in a new tab so the user can view and print it. */
function openPdfBlob(blob) {
	const url = URL.createObjectURL(blob);
	if (!window.open(url, "_blank", "noopener")) toast.error("Your browser blocked the document tab — allow popups for this site and try again.");
	setTimeout(() => URL.revokeObjectURL(url), 6e4);
}
/**
* Send a PDF blob straight to the print dialog.
*
* A bulk "Print" is a print, not a "open a tab and let the user press print
* again". The blob is loaded into a hidden same-origin frame and its own print
* dialog is invoked; the frame is torn down afterwards.
*/
function printPdfBlob(blob) {
	const url = URL.createObjectURL(blob);
	const frame = document.createElement("iframe");
	frame.setAttribute("aria-hidden", "true");
	frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
	const cleanup = () => {
		URL.revokeObjectURL(url);
		frame.remove();
	};
	frame.onload = () => {
		try {
			frame.contentWindow?.focus();
			frame.contentWindow?.print();
		} catch {
			toast.error("The document could not be sent to the printer — download it instead.");
		}
		setTimeout(cleanup, 6e4);
	};
	frame.src = url;
	document.body.appendChild(frame);
}
//#endregion
//#region resources/js/features/printing/workspace/BatchPrintView.tsx
var import_jsx_runtime = require_jsx_runtime();
/**
* A batch surface built on the same workspace as a single document.
*
* The preview is the first selected document; Print, Download and Share act on
* the whole selected set through the existing bulk PDF endpoint. Choosing a
* profile reloads this page with the same ids and the new profile, so the
* preview and the batch PDF stay in agreement without touching the default.
*/
function BatchPrintView({ document, title, documents, ids, total, profiles, profileSwitchUrl, pdfEndpoint, filename, backUrl, previewLabel, children }) {
	const [sharing, setSharing] = (0, import_react.useState)(false);
	const fetchPdf = () => fetchPdfPost(pdfEndpoint, ids, document.profile_id);
	const printAll = async () => {
		try {
			printPdfBlob(await fetchPdf());
		} catch {
			toast.error("Could not prepare the PDF.");
		}
	};
	const downloadAll = async () => {
		try {
			openPdfBlob(await fetchPdf());
		} catch {
			toast.error("Could not prepare the PDF.");
		}
	};
	const shareAll = async () => {
		if (sharing) return;
		setSharing(true);
		try {
			const blob = await fetchPdf();
			const file = new File([blob], filename, { type: "application/pdf" });
			await shareInvoiceFile({
				file,
				message: `*${title}*\n\n${documents.length} documents\nTotal: ${formatCurrency(total)}`,
				onFallback: () => openPdfBlob(file)
			});
		} catch {
			toast.error("Could not share the PDF.");
		} finally {
			setSharing(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PrintWorkspace, {
		document,
		title,
		documentNumber: `${documents.length} selected`,
		total,
		profiles,
		profileSwitchUrl,
		profileSwitchParams: { ids },
		backUrl,
		actions: {
			onPrint: printAll,
			onDownload: downloadAll,
			onShare: shareAll,
			sharing
		},
		batch: {
			count: documents.length,
			previewLabel,
			documents
		},
		children
	});
}
//#endregion
export { BatchPrintView as t };
