import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { t as Download } from "./download-CTeSL13_.js";
import { t as FileSpreadsheet } from "./file-spreadsheet-823D_C7d.js";
import { t as FileText } from "./file-text-CkmQ0M6N.js";
import { t as LoaderCircle } from "./loader-circle-CdtlPMRw.js";
import { t as Printer } from "./printer-SCaoHvv-.js";
import { t as RefreshCw } from "./refresh-cw-DGGw9qMI.js";
import { t as Share2 } from "./share-2-BDkinF3u.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { Dt as toast, xt as ChevronDown } from "./app-BKrmeDaw.js";
import { t as usePermission } from "./PermissionGuard-BWK8KYnl.js";
//#region resources/js/Pages/reports/components/ReportToolbar.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ReportToolbar({ onPrint, onRefresh, csvExportUrl, excelExportUrl, pdfExportUrl, shareUrl, reportTitle, currentFilters }) {
	const canPrint = usePermission("reports", "print");
	const canExport = usePermission("reports", "export");
	const [exportOpen, setExportOpen] = (0, import_react.useState)(false);
	const [shareOpen, setShareOpen] = (0, import_react.useState)(false);
	const [sharing, setSharing] = (0, import_react.useState)(false);
	const exportRef = (0, import_react.useRef)(null);
	const shareRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const close = (e) => {
			if (exportRef.current && !exportRef.current.contains(e.target)) setExportOpen(false);
			if (shareRef.current && !shareRef.current.contains(e.target)) setShareOpen(false);
		};
		document.addEventListener("mousedown", close);
		return () => document.removeEventListener("mousedown", close);
	}, []);
	const buildShareUrl = (format) => {
		if (!shareUrl) return "#";
		const params = new URLSearchParams(currentFilters || {});
		params.set("format", format);
		return `${shareUrl}?${params.toString()}`;
	};
	const withFilters = (url) => {
		if (!currentFilters || Object.keys(currentFilters).length === 0) return url;
		const params = new URLSearchParams(currentFilters);
		return `${url}${url.includes("?") ? "&" : "?"}${params.toString()}`;
	};
	const handleShare = async () => {
		if (!shareUrl) {
			toast.info("Share not available for this report");
			return;
		}
		if (!navigator.share || !navigator.canShare) {
			window.open(buildShareUrl("pdf"), "_blank");
			toast.success("PDF downloaded");
			return;
		}
		setSharing(true);
		try {
			const data = await (await fetch(buildShareUrl("share"))).json();
			const blob = await (await fetch(data.url)).blob();
			const file = new File([blob], data.filename, { type: "application/pdf" });
			if (navigator.canShare({ files: [file] })) await navigator.share({
				title: reportTitle || "Report",
				text: reportTitle || "Report from Invenos",
				files: [file]
			});
			else await navigator.share({
				title: reportTitle || "Report",
				text: `${reportTitle || "Report"} — ${buildShareUrl("pdf")}`,
				url: buildShareUrl("pdf")
			});
		} catch (err) {
			if (err.name !== "AbortError") {
				toast.error("Share failed. Try downloading instead.");
				window.open(buildShareUrl("pdf"), "_blank");
			}
		} finally {
			setSharing(false);
			setShareOpen(false);
		}
	};
	const handlePrint = onPrint || (() => window.print());
	const handleRefresh = onRefresh || (() => window.location.reload());
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center gap-1",
		"data-print": "hide",
		children: [
			canPrint && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				onClick: handlePrint,
				className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors cursor-pointer",
				title: "Print",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "size-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hidden sm:inline",
					children: "Print"
				})]
			}),
			canExport && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative",
				ref: exportRef,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setExportOpen(!exportOpen),
					className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors cursor-pointer",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-3.5" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hidden sm:inline",
							children: "Export"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "size-3" })
					]
				}), exportOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute right-0 top-full mt-1 w-40 rounded-xl border border-border bg-card shadow-lg z-50 py-1",
					children: [
						csvExportUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: withFilters(csvExportUrl),
							className: "flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "size-3.5 text-emerald-600" }), "CSV"]
						}),
						excelExportUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: withFilters(excelExportUrl),
							className: "flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "size-3.5 text-blue-600" }), "Excel"]
						}),
						pdfExportUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: withFilters(pdfExportUrl),
							target: "_blank",
							rel: "noopener",
							className: "flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "size-3.5 text-red-500" }), "PDF"]
						}),
						!csvExportUrl && !excelExportUrl && !pdfExportUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "px-3 py-2 text-xs text-muted-foreground",
							children: "No export options"
						})
					]
				})]
			}),
			canExport && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative",
				ref: shareRef,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setShareOpen(!shareOpen),
					disabled: sharing,
					className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors cursor-pointer disabled:opacity-50",
					children: [
						sharing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "size-3.5" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hidden sm:inline",
							children: "Share"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "size-3" })
					]
				}), shareOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "absolute right-0 top-full mt-1 w-48 rounded-xl border border-border bg-card shadow-lg z-50 py-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: handleShare,
							className: "w-full flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors text-left",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "size-3.5 text-primary" }),
								"Share via...",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[9px] text-muted-foreground ml-auto",
									children: "PDF"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: buildShareUrl("pdf"),
							target: "_blank",
							rel: "noopener",
							className: "flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-3.5" }), "Download PDF"]
						}),
						shareUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
							href: buildShareUrl("pdf"),
							target: "_blank",
							rel: "noopener",
							className: "flex items-center gap-2 px-3 py-2 text-xs text-foreground hover:bg-muted transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "size-3.5" }), "Print PDF"]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: handleRefresh,
				className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border text-xs font-medium hover:bg-muted transition-colors cursor-pointer",
				title: "Refresh",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "size-3.5" })
			})
		]
	});
}
//#endregion
export { ReportToolbar };
