import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3 } from "./index.esm-DzyjH29e.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as ExternalLink } from "./external-link-BeGckZzO.js";
import { t as Info } from "./info-afhqMDHO.js";
import { t as Printer } from "./printer-SCaoHvv-.js";
import { t as Share2 } from "./share-2-BDkinF3u.js";
import { t as X } from "./x-BQUS0s1U.js";
import { i as ZoomIn, r as ZoomOut } from "./DocumentBody-CRJ5xOcK.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { I as toast, r as formatDate, t as formatCurrency } from "./app-FcS__GHb.js";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, r as DialogDescription, t as Dialog } from "./dialog-DcxXwhj1.js";
import { t as usePermission } from "./PermissionGuard-C2R6psJa.js";
import { t as shareInvoice } from "./share-invoice-UuywQbJu.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var FileDown = createLucideIcon("file-down", [
	["path", {
		d: "M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z",
		key: "1oefj6"
	}],
	["path", {
		d: "M14 2v5a1 1 0 0 0 1 1h5",
		key: "wfsgrz"
	}],
	["path", {
		d: "M12 18v-6",
		key: "17g6i2"
	}],
	["path", {
		d: "m9 15 3 3 3-3",
		key: "1npd3o"
	}]
]);
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Maximize2 = createLucideIcon("maximize-2", [
	["path", {
		d: "M15 3h6v6",
		key: "1q9fwt"
	}],
	["path", {
		d: "m21 3-7 7",
		key: "1l2asr"
	}],
	["path", {
		d: "m3 21 7-7",
		key: "tjx5ai"
	}],
	["path", {
		d: "M9 21H3v-6",
		key: "wtvkvv"
	}]
]);
//#endregion
//#region resources/js/features/printing/workspace/ProfileSelector.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
/**
* Compact profile picker.
*
* Cards while the list is short enough to scan, a select once it would crowd
* the page, and a plain summary when there is nothing to choose. The selection
* is a view choice: it never writes the company default.
*/
function ProfileSelector({ profiles, activeProfileId, onChange, className }) {
	const active = profiles.find((profile) => profile.id === activeProfileId) ?? profiles.find((profile) => profile.is_default) ?? profiles[0];
	if (profiles.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("rounded-lg border px-3 py-2.5", className),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs font-medium text-muted-foreground",
			children: "Printing profile"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-0.5 text-sm",
			children: "Built-in default"
		})]
	});
	if (profiles.length === 1) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("rounded-lg border px-3 py-2.5", className),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-medium text-muted-foreground",
				children: "Printing profile"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-0.5 flex flex-wrap items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium",
					children: active.name
				}), active.is_default && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DefaultBadge, {})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-[11px] text-muted-foreground",
				children: descriptor(active)
			})
		]
	});
	if (profiles.length > 6) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: cn("block", className),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs font-medium text-muted-foreground",
			children: "Printing profile"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
			value: active?.id ?? "",
			onChange: (event) => onChange(Number(event.target.value)),
			className: "mt-1 min-h-11 w-full rounded-md border bg-background px-3 text-sm",
			children: profiles.map((profile) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
				value: profile.id,
				children: [
					profile.name,
					" · ",
					descriptor(profile)
				]
			}, profile.id))
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-medium text-muted-foreground",
				children: "Printing profile"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-[10px] text-muted-foreground",
				children: [profiles.length, " available"]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-1.5 flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-1 lg:overflow-visible",
			children: profiles.map((profile) => {
				const selected = profile.id === active?.id;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"aria-pressed": selected,
					onClick: () => onChange(profile.id),
					className: cn("min-h-11 min-w-[10.5rem] shrink-0 rounded-lg border p-2.5 text-left transition-colors lg:min-w-0", selected ? "border-teal-600 bg-teal-600/5 ring-1 ring-teal-600" : "hover:bg-muted/40"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate text-sm font-medium",
							children: profile.name
						}), profile.is_default && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DefaultBadge, {})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mt-0.5 block truncate text-[11px] text-muted-foreground",
						children: descriptor(profile)
					})]
				}, profile.id);
			})
		})]
	});
}
function descriptor(profile) {
	return [profile.paper_label, profile.layout_label].filter(Boolean).join(" · ") || "Saved profile";
}
function DefaultBadge() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "shrink-0 rounded-full bg-teal-600/10 px-1.5 py-0.5 text-[9px] font-medium text-teal-700 dark:text-teal-300",
		children: "Default"
	});
}
//#endregion
//#region resources/js/features/printing/workspace/ScaledPaper.tsx
var MM_TO_PX = 96 / 25.4;
/**
* Shows a real-millimetre paper at a readable scale.
*
* The paper itself keeps its true mm width and never reflows; only the visual
* transform changes. Print media resets the transform (see print.css), so the
* same DOM is both the preview and the printed page.
*/
function ScaledPaper({ paperWidthMm, zoom = 1, className, children }) {
	const frameRef = (0, import_react.useRef)(null);
	const paperRef = (0, import_react.useRef)(null);
	const [frameWidth, setFrameWidth] = (0, import_react.useState)(0);
	const [paperHeight, setPaperHeight] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		if (!frameRef.current) return;
		const observer = new ResizeObserver((entries) => {
			for (const entry of entries) setFrameWidth(entry.contentRect.width);
		});
		observer.observe(frameRef.current);
		return () => observer.disconnect();
	}, []);
	(0, import_react.useEffect)(() => {
		if (!paperRef.current) return;
		const observer = new ResizeObserver((entries) => {
			for (const entry of entries) setPaperHeight(entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height);
		});
		observer.observe(paperRef.current);
		return () => observer.disconnect();
	}, []);
	const paperPx = paperWidthMm * MM_TO_PX;
	const scale = (frameWidth > 0 ? Math.min(1, frameWidth / paperPx) : 1) * zoom;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: frameRef,
		className: cn("print-preview-frame w-full", className),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "print-preview-footprint mx-auto",
			style: {
				width: paperPx * scale,
				height: paperHeight > 0 ? paperHeight * scale : void 0
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				ref: paperRef,
				className: "print-preview-scale origin-top-left",
				style: {
					width: `${paperWidthMm}mm`,
					transform: `scale(${scale})`
				},
				children
			})
		})
	});
}
//#endregion
//#region resources/js/features/printing/workspace/WorkspaceOptions.tsx
var LAYOUT_LABELS = {
	classic: "Classic",
	compact: "Compact",
	thermal: "Thermal receipt"
};
/**
* Software-specific options, separated from the browser's printer dialog.
*
* Everything here is derived from the selected profile. Temporary overrides
* are deliberately not offered: the PDF route has no draft-override contract,
* so a toggle here would change the preview and the browser print but not the
* downloaded document. Profile-level configuration stays in Printing Settings.
*/
function WorkspaceOptions({ document, activeProfile, alternatePdf, onAlternatePdf }) {
	const canEditProfile = usePermission("settings", "view");
	const visibility = Object.values(document.config.visibility ?? {});
	const shown = visibility.filter(Boolean).length;
	const layout = activeProfile?.layout_label ?? LAYOUT_LABELS[document.layout] ?? document.layout;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "rounded-xl border p-3",
			"aria-labelledby": "workspace-document-options",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						id: "workspace-document-options",
						className: "text-sm font-medium",
						children: "Document options"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground",
						children: "From profile"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
					className: "mt-2 space-y-1.5 text-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OptionRow, {
							label: "Paper",
							value: `${document.paper.label} · ${document.paper.kind === "roll" ? "roll" : "sheet"}`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OptionRow, {
							label: "Size",
							value: paperSize(document)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OptionRow, {
							label: "Layout",
							value: layout
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OptionRow, {
							label: "Profile",
							value: activeProfile?.name ?? "Built-in default"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(OptionRow, {
							label: "Fields",
							value: `${shown} of ${visibility.length} shown`
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-[11px] leading-snug text-muted-foreground",
					children: "These values belong to the selected profile. Changing them would change every document that uses it."
				}),
				canEditProfile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					variant: "link",
					className: "mt-1 h-auto justify-start px-0 text-xs",
					onClick: () => router3.visit("/company/settings/printing"),
					children: ["Edit in Printing Settings ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "size-3" })]
				}),
				alternatePdf && onAlternatePdf && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					type: "button",
					variant: "outline",
					className: "mt-2 min-h-11 w-full sm:min-h-0",
					onClick: onAlternatePdf,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileDown, { className: "size-4" }),
						" ",
						alternatePdf.label
					]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "rounded-xl border p-3",
			"aria-labelledby": "workspace-printer-options",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				id: "workspace-printer-options",
				className: "text-sm font-medium",
				children: "Printer settings"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-1.5 flex gap-2 text-[11px] leading-snug text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "mt-0.5 size-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Printer, copies, duplex, colour, paper tray and margins are handled by your browser's print dialog. Invenos prepares the document; the browser and operating system drive the hardware." })]
			})]
		})]
	});
}
function OptionRow({ label, value }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-baseline justify-between gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
			className: "text-muted-foreground",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
			className: "min-w-0 truncate text-right font-medium",
			children: value
		})]
	});
}
function paperSize(document) {
	const width = millimetres(document.paper.widthMm);
	if (document.paper.heightMm === null) return `${width} mm wide`;
	return `${width} × ${millimetres(document.paper.heightMm)} mm`;
}
function millimetres(value) {
	return String(Math.round(value * 10) / 10);
}
//#endregion
//#region resources/js/features/printing/workspace/PrintWorkspace.tsx
/**
* The shared print surface.
*
* Every document type mounts this: a compact header, profile choice, the real
* paper preview, the document-derived options and the actions. Profile choice
* is a view state carried in the URL; it never writes the company default.
*/
function PrintWorkspace({ document, title, documentNumber, partyName, date, status, total, outstanding, profiles, profileSwitchUrl, profileSwitchParams, pdfUrl, pdfFilename, whatsappNumber, alternatePdf, backUrl, actions, batch, children }) {
	const [zoom, setZoom] = (0, import_react.useState)(1);
	const [previewOpen, setPreviewOpen] = (0, import_react.useState)(false);
	const [sharing, setSharing] = (0, import_react.useState)(false);
	const activeProfile = profiles.find((profile) => profile.id === document.profile_id) ?? profiles.find((profile) => profile.is_default) ?? profiles[0];
	const withProfile = (url) => {
		if (!document.profile_id) return url;
		const [path, query = ""] = url.split("?");
		const params = new URLSearchParams(query);
		params.set("profile_id", String(document.profile_id));
		return `${path}?${params.toString()}`;
	};
	const pdfHref = pdfUrl ? withProfile(pdfUrl) : null;
	const alternateHref = alternatePdf ? withProfile(alternatePdf.url) : null;
	const changeProfile = (id) => {
		router3.get(profileSwitchUrl, {
			...profileSwitchParams,
			profile_id: id
		}, { preserveScroll: true });
	};
	const openDocument = (url) => {
		if (!window.open(url, "_blank", "noopener")) toast.error("Your browser blocked the document — allow popups for this site and try again.");
	};
	const shareMessage = [
		`*${title}*`,
		"",
		documentNumber,
		partyName ? partyName : null,
		total !== void 0 ? `Total: ${formatCurrency(total)}` : null,
		outstanding && outstanding > 0 ? `Outstanding: ${formatCurrency(outstanding)}` : null
	].filter(Boolean).join("\n");
	const sharePdf = async () => {
		if (!pdfHref || sharing) return;
		setSharing(true);
		try {
			await shareInvoice({
				pdfUrl: pdfHref,
				filename: pdfFilename ?? `${documentNumber}.pdf`,
				message: shareMessage,
				whatsappNumber
			});
		} catch {
			toast.error("Could not share the document");
		} finally {
			setSharing(false);
		}
	};
	const activeSharing = actions?.sharing ?? sharing;
	const print = actions?.onPrint ?? (() => window.print());
	const download = actions?.onDownload ?? (pdfHref ? () => openDocument(pdfHref) : void 0);
	const share = actions?.onShare ?? (pdfHref ? sharePdf : void 0);
	const previewName = batch ? `Previewing ${batch.previewLabel ?? batch.documents[0]?.label ?? "first document"}` : partyName || "Document";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "print-page mx-auto max-w-[1500px] p-3 pb-40 sm:p-5 sm:pb-40 md:pb-8 lg:p-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "no-print sticky top-0 z-30 -mx-3 border-b bg-background/95 px-3 backdrop-blur sm:-mx-5 sm:px-5 lg:-mx-6 lg:px-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-h-14 items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "ghost",
							size: "icon-touch",
							"aria-label": "Back to document",
							onClick: () => router3.visit(backUrl),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-medium",
								children: title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "truncate text-[11px] text-muted-foreground",
								children: [documentNumber, partyName ? ` · ${partyName}` : ""]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "hidden items-center gap-2 md:flex",
							children: [
								download && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									onClick: download,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileDown, { className: "size-4" }), " PDF"]
								}),
								share && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									variant: "outline",
									onClick: share,
									disabled: activeSharing,
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "size-4" }),
										" ",
										activeSharing ? "Sharing…" : "Share"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									onClick: print,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "size-4" }), " Print"]
								})
							]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "no-print mt-3 rounded-xl border p-3 sm:p-4",
				"aria-label": "Document summary",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-start justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-semibold uppercase tracking-wide text-teal-700 dark:text-teal-300",
										children: title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "rounded-full border px-2 py-0.5 text-[10px] font-medium text-muted-foreground",
										children: documentNumber
									}),
									status && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium capitalize text-muted-foreground",
										children: status
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 truncate text-lg font-semibold",
								children: previewName
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: date ? formatDate(date) : " "
							})
						]
					}), total !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-right",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[10px] font-medium uppercase tracking-wide text-muted-foreground",
								children: "Total"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-base font-semibold tabular-nums",
								children: formatCurrency(total)
							}),
							outstanding !== void 0 && outstanding > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-amber-700 dark:text-amber-400",
								children: [formatCurrency(outstanding), " outstanding"]
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "print-workspace-grid mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "print-workspace-main min-w-0 space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "no-print lg:hidden",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileSelector, {
								profiles,
								activeProfileId: document.profile_id,
								onChange: changeProfile
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2 text-xs text-muted-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-foreground",
										children: "Preview"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "rounded bg-muted px-1.5 py-0.5",
										children: document.paper.label
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "rounded bg-muted px-1.5 py-0.5",
										children: activeProfile?.layout_label ?? document.layout
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomControls, {
									zoom,
									setZoom
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									size: "icon-touch",
									className: "ml-1 hidden sm:size-8 md:inline-flex lg:hidden",
									"aria-label": "Full-screen preview",
									onClick: () => setPreviewOpen(true),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "size-4" })
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "print-preview-scroll overflow-auto rounded-xl border bg-muted/40 p-3 sm:p-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScaledPaper, {
								paperWidthMm: document.paper.widthMm,
								zoom,
								children
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
					className: "no-print min-w-0 space-y-3",
					children: [
						batch && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BatchSummary, { batch }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hidden lg:block",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileSelector, {
								profiles,
								activeProfileId: document.profile_id,
								onChange: changeProfile
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceOptions, {
							document,
							activeProfile,
							alternatePdf,
							onAlternatePdf: alternateHref ? () => openDocument(alternateHref) : void 0
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "no-print fixed inset-x-0 bottom-[calc(4rem+var(--safe-bottom))] z-30 border-t bg-background/95 px-3 py-2 backdrop-blur md:hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-lg items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							className: "min-h-11 flex-1",
							onClick: print,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "size-4" }), " Print"]
						}),
						download && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							size: "icon-touch",
							"aria-label": "Download PDF",
							onClick: download,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileDown, { className: "size-4" })
						}),
						share && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							size: "icon-touch",
							"aria-label": "Share",
							onClick: share,
							disabled: activeSharing,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "size-4" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							size: "icon-touch",
							"aria-label": "Full-screen preview",
							onClick: () => setPreviewOpen(true),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, { className: "size-4" })
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: previewOpen,
				onOpenChange: setPreviewOpen,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					showCloseButton: false,
					className: "no-print inset-0 top-0 left-0 flex h-[100dvh] max-h-[100dvh] w-auto max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-none",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, {
						className: "flex shrink-0 flex-row items-center justify-between gap-3 border-b px-4 py-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
							className: "text-base",
							children: "Document preview"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogDescription, {
							className: "text-xs",
							children: [
								document.paper.label,
								" · ",
								activeProfile?.layout_label ?? document.layout
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomControls, {
								zoom,
								setZoom
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "ghost",
								size: "icon-touch",
								"aria-label": "Close preview",
								onClick: () => setPreviewOpen(false),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "min-h-0 flex-1 overflow-auto p-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScaledPaper, {
							paperWidthMm: document.paper.widthMm,
							zoom,
							children
						})
					})]
				})
			})
		]
	});
}
function BatchSummary({ batch }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-xl border p-3",
		"aria-labelledby": "batch-summary-title",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
				id: "batch-summary-title",
				className: "text-sm font-medium",
				children: [
					batch.count,
					" document",
					batch.count === 1 ? "" : "s"
				]
			}), batch.previewLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "truncate text-[10px] text-muted-foreground",
				children: ["Previewing ", batch.previewLabel]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "mt-1.5 max-h-52 space-y-1 overflow-auto text-xs",
			children: batch.documents.map((doc) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
				className: "flex items-baseline justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "min-w-0 truncate",
					children: doc.label
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "shrink-0 tabular-nums text-muted-foreground",
					children: doc.total !== void 0 ? formatCurrency(doc.total) : ""
				})]
			}, doc.id))
		})]
	});
}
function ZoomControls({ zoom, setZoom }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "inline-flex items-center rounded-md border",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "button",
				variant: "ghost",
				size: "icon-touch",
				className: "rounded-r-none sm:size-8",
				"aria-label": "Zoom out",
				disabled: zoom <= .5,
				onClick: () => setZoom(Math.max(.5, Math.round((zoom - .1) * 10) / 10)),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomOut, { className: "size-4" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				className: "min-h-11 border-x px-2 text-xs tabular-nums text-muted-foreground hover:text-foreground sm:min-h-8",
				"aria-label": "Reset zoom",
				onClick: () => setZoom(1),
				children: [Math.round(zoom * 100), "%"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				type: "button",
				variant: "ghost",
				size: "icon-touch",
				className: "rounded-l-none sm:size-8",
				"aria-label": "Zoom in",
				disabled: zoom >= 2,
				onClick: () => setZoom(Math.min(2, Math.round((zoom + .1) * 10) / 10)),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomIn, { className: "size-4" })
			})
		]
	});
}
//#endregion
export { PrintWorkspace as t };
