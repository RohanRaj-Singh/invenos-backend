import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { n as pageRule } from "./BusinessHeader-BDuZMVvd.js";
//#region resources/js/features/printing/components/PrintLayout.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
/**
* Document container.
*
* The `@page` rule comes from the resolved print profile, so the browser's
* print dialog offers the paper the business actually loads — an 80 mm roll for
* a receipt, A4 for an invoice — instead of whatever the last print job used.
*
* On screen the paper is drawn at its real width, so what the operator sees
* before printing is the shape the printer receives: a narrow roll for a
* receipt, a sheet for an invoice. A roll has no fixed height — the browser
* grows the page with the content, the same behaviour the PDF engine reaches by
* re-rendering a taller page.
*/
function PrintLayout({ document: ctx, children, preview = false }) {
	const printedAt = (/* @__PURE__ */ new Date()).toLocaleString();
	const showPrintDate = ctx.config.visibility.show_print_date ?? false;
	const isRoll = ctx.paper.kind === "roll";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { dangerouslySetInnerHTML: (0, import_react.useMemo)(() => ({ __html: pageRule(ctx.paper) }), [ctx.paper]) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `print-paper ${isRoll ? "paper-roll paper-thermal" : ""}`,
			style: {
				width: `${ctx.paper.widthMm}mm`,
				maxWidth: "100%"
			},
			"data-preview": preview ? "true" : void 0,
			children
		}),
		showPrintDate && !isRoll && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "print-only print-running-footer",
			children: [
				ctx.branding?.business_name ? `${ctx.branding.business_name} · ` : "",
				"Printed ",
				printedAt
			]
		})
	] });
}
//#endregion
export { PrintLayout as t };
