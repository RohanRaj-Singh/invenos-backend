import { I as toast } from "./app-FcS__GHb.js";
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
* Whether this browser can hand a file to the operating system's share sheet.
*
* Deliberately asks the browser what it can do rather than what it is: Edge and
* Chrome on Windows both open the native Windows Share panel, Chrome on Android
* and Safari on iOS open their own sheets, and Firefox on desktop has no
* `navigator.share` at all. A user-agent check would send Edge and Chrome down
* the download fallback despite the panel working.
*
* `isSecureContext` is part of the Web Share contract — `navigator.share` is
* simply absent over plain HTTP, so the check is belt-and-braces.
*/
function canShareFiles() {
	return typeof navigator !== "undefined" && typeof navigator.share === "function" && typeof navigator.canShare === "function" && typeof window !== "undefined" && window.isSecureContext;
}
/** True when the browser can share this particular file. */
function canShareThisFile(file) {
	return canShareFiles() && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
}
/** True when the browser can share text but not necessarily files. */
function canShareText() {
	return typeof navigator !== "undefined" && typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ text: "probe" });
}
/** Trigger a real browser download for a URL the server generated. */
function downloadUrl(url) {
	const link = document.createElement("a");
	link.href = url;
	link.download = "";
	link.rel = "noopener";
	document.body.appendChild(link);
	link.click();
	link.remove();
}
/** Trigger a download from an already-fetched blob, so the PDF is not fetched twice. */
function downloadBlob(blob, filename) {
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	link.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1e4);
}
/**
* Hand an already-built PDF file to the OS share sheet.
*
* The ladder, most specific first:
*
* 1. the browser can share this file — native sheet, WhatsApp among the targets
* 2. it can share text but not files — the message goes to the sheet, and the
*    caller's `onFallback` still runs so the document is not lost
* 3. neither — download plus the WhatsApp chat, as before
*
* `onFallback` lets the caller download the document itself (a POST-built blob
* cannot be re-fetched with a plain URL).
*/
async function shareInvoiceFile({ file, message, whatsappNumber, onFallback }) {
	const fallback = () => {
		onFallback();
		window.open(whatsappUrl(whatsappNumber, message), "_blank", "noopener");
		toast.success("Document downloaded. Attach the PDF in WhatsApp.", { duration: 6e3 });
		return "fallback";
	};
	if (!canShareFiles()) return fallback();
	if (canShareThisFile(file)) try {
		await navigator.share({
			files: [file],
			text: message
		});
		return "shared";
	} catch (error) {
		if (error instanceof DOMException && (error.name === "AbortError" || error.name === "NotAllowedError")) return "cancelled";
		return fallback();
	}
	if (canShareText()) try {
		await navigator.share({ text: message });
		onFallback();
		toast.success("Document downloaded. The message was shared without the attachment.", { duration: 6e3 });
		return "shared-text";
	} catch (error) {
		if (error instanceof DOMException && (error.name === "AbortError" || error.name === "NotAllowedError")) return "cancelled";
	}
	return fallback();
}
/**
* Share a sale invoice, or a purchase document.
*
* The capability check decides whether the PDF is fetched at all. A browser
* with no `navigator.share` (Firefox on desktop) never fetches, so the
* fallback's download is the only request made.
*
* A deliberate cancel never triggers the fallback.
*/
async function shareInvoice({ pdfUrl, filename, message, whatsappNumber }) {
	const sharingSupported = canShareFiles();
	const pdfRequest = sharingSupported ? fetch(pdfUrl, { credentials: "same-origin" }) : null;
	const fallback = () => {
		downloadUrl(pdfUrl);
		window.open(whatsappUrl(whatsappNumber, message), "_blank", "noopener");
		toast.success("Invoice downloaded. Attach the PDF in WhatsApp.", { duration: 6e3 });
		return "fallback";
	};
	if (!sharingSupported || !pdfRequest) return fallback();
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
	let blob;
	let file;
	try {
		blob = await response.blob();
		file = new File([blob], filename, { type: "application/pdf" });
	} catch {
		toast.error("Could not prepare the invoice file.");
		return "failed";
	}
	return shareInvoiceFile({
		file,
		message,
		whatsappNumber,
		onFallback: () => downloadBlob(blob, filename)
	});
}
//#endregion
export { shareInvoiceFile as n, shareInvoice as t };
