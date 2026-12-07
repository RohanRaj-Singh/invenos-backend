import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
//#region resources/js/domain/printing/context.ts
/**
* Read a visibility flag. A missing key means the setting was never configured,
* which is not the same as "hide it" — unknown settings stay on.
*/
function visibilityOf(document) {
	return document?.config?.visibility ?? {};
}
/** The document heading: the profile's title, else the company's, else a default. */
function documentTitle(document, fallback) {
	const fromProfile = document?.config?.text?.document_title?.trim();
	const fromBranding = document?.branding?.document_title?.trim();
	return fromProfile || fromBranding || fallback;
}
/**
* A `@page` rule for the browser's print dialog, from the resolved paper size.
*
* A roll has no fixed height: the browser grows the page with the content, the
* same behaviour the PDF engine reaches by re-rendering a taller page.
*/
function pageRule(paper) {
	if (!paper) return "@page { margin: 12mm; }";
	const height = paper.heightMm !== null ? `${paper.heightMm}mm` : "auto";
	return `@page { size: ${paper.widthMm}mm ${height}; margin: ${paper.kind === "roll" ? "3mm" : "10mm"}; }`;
}
//#endregion
//#region resources/js/features/printing/components/BusinessHeader.tsx
var import_jsx_runtime = require_jsx_runtime();
/**
* The business's identity, as the resolved context presents it.
*
* The logo's width and alignment come from the profile's branding settings, so
* the same logo can sit large and centred on a receipt and small and left on an
* invoice without a second upload.
*/
function BusinessHeader({ document, fallbackTitle, compact = false }) {
	const b = document.branding || {};
	const v = visibilityOf(document);
	const show = (key, def = true) => v[key] ?? def;
	const logoWidthMm = document.config.branding.logo_width_mm;
	const logoAlign = document.config.branding.logo_align;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mb-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: `flex items-start ${logoAlign === "center" ? "flex-col items-center text-center" : "justify-between"}`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-4",
				children: [show("show_business_logo") && b.business_logo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: b.business_logo,
					alt: "",
					className: "object-contain shrink-0",
					style: {
						width: `${logoWidthMm}mm`,
						maxHeight: compact ? "16mm" : "24mm"
					}
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					show("show_business_name") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: compact ? "text-lg font-bold text-gray-900" : "text-xl font-bold text-gray-900",
						children: b.business_name || ""
					}),
					show("show_business_address") && b.address && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-gray-500 mt-0.5",
						children: b.address
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-xs text-gray-500 mt-1 space-x-3",
						children: [
							show("show_business_phone") && b.phone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: b.phone }),
							show("show_business_email") && b.email && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: b.email }),
							show("show_business_website") && b.website && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: b.website })
						]
					}),
					show("show_tax_number") && b.tax_number && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-gray-500 mt-1",
						children: ["NTN: ", b.tax_number]
					})
				] })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: `${compact ? "text-base" : "text-lg"} font-bold text-gray-800 uppercase tracking-wide shrink-0`,
				children: documentTitle(document, fallbackTitle)
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("hr", { className: "border-t-2 border-gray-800 mt-4" })]
	});
}
//#endregion
export { pageRule as n, visibilityOf as r, BusinessHeader as t };
