import { P as toast } from "./app-DknjJDlO.js";
//#region resources/js/lib/whatsapp.ts
/**
* WhatsApp deep links for invoice sharing.
*
* `number` is the backend-normalized destination (digits only). When it is
* missing the chat picker is used, so the customer never receives a malformed
* link.
*/
function whatsappUrl(number, message) {
	const text = `text=${encodeURIComponent(message)}`;
	return number ? `https://wa.me/${number}?${text}` : `https://wa.me/?${text}`;
}
//#endregion
//#region resources/js/lib/share-invoice.ts
/**
* Chrome throws AbortError both when the user closes the share sheet and when
* the desktop share sheet has no handler, so the two cannot be told apart after
* the fact. Detect the platform first instead of guessing.
*
* iPads report a Mac user agent, which is why touch points are checked too.
*/
function isMobileDevice() {
	if (typeof navigator === "undefined") return false;
	const ua = navigator.userAgent;
	if (/android|iphone|ipod/i.test(ua)) return true;
	return /ipad|macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
}
/** Trigger a real browser download using the filename the server sends. */
function download(url) {
	const link = document.createElement("a");
	link.href = url;
	link.download = "";
	link.rel = "noopener";
	document.body.appendChild(link);
	link.click();
	link.remove();
}
/**
* Hand an already-built PDF file to the OS share sheet, falling back to a
* download plus the WhatsApp chat.
*
* `onFallback` lets the caller download the document itself (a POST-built blob
* cannot be re-fetched with a plain URL).
*/
async function shareInvoiceFile({ file, message, whatsappNumber, onFallback }) {
	const canShareFiles = typeof navigator !== "undefined" && typeof navigator.canShare === "function" && typeof navigator.share === "function" && window.isSecureContext && isMobileDevice();
	const fallback = () => {
		onFallback();
		window.open(whatsappUrl(whatsappNumber, message), "_blank", "noopener");
		toast.success("Document downloaded. Attach the PDF in WhatsApp.", { duration: 6e3 });
		return "fallback";
	};
	if (!canShareFiles) return fallback();
	if (!navigator.canShare({ files: [file] })) return fallback();
	try {
		await navigator.share({
			files: [file],
			text: message
		});
		return "shared";
	} catch (error) {
		if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
		return fallback();
	}
}
/**
* Share a sale invoice through WhatsApp.
*
* Mobile: hand the real PDF to the OS share sheet so WhatsApp opens with the
* file attached. Desktop or unsupported browsers: download the PDF and open the
* customer's chat. A deliberate cancel never triggers the fallback.
*/
async function shareInvoice({ pdfUrl, filename, message, whatsappNumber }) {
	const canShareFiles = typeof navigator !== "undefined" && typeof navigator.canShare === "function" && typeof navigator.share === "function" && window.isSecureContext && isMobileDevice();
	const pdfRequest = canShareFiles ? fetch(pdfUrl, { credentials: "same-origin" }) : null;
	const fallback = () => {
		download(pdfUrl);
		window.open(whatsappUrl(whatsappNumber, message), "_blank", "noopener");
		toast.success("Invoice downloaded. Attach the PDF in WhatsApp.", { duration: 6e3 });
		return "fallback";
	};
	if (!canShareFiles || !pdfRequest) return fallback();
	let response;
	try {
		response = await pdfRequest;
	} catch {
		toast.error("Could not reach the server. Check your connection.");
		return "failed";
	}
	if (response.status === 401 || response.status === 403) {
		toast.error("You do not have permission to share this invoice.");
		return "failed";
	}
	if (!response.ok) {
		toast.error("The invoice could not be generated.");
		return "failed";
	}
	let file;
	try {
		const blob = await response.blob();
		file = new File([blob], filename, { type: "application/pdf" });
	} catch {
		toast.error("Could not prepare the invoice file.");
		return "failed";
	}
	return shareInvoiceFile({
		file,
		message,
		whatsappNumber,
		onFallback: () => download(pdfUrl)
	});
}
//#endregion
export { shareInvoiceFile as n, whatsappUrl as r, shareInvoice as t };
