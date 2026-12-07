import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { n as Link_default } from "./index.esm-DzyjH29e.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as Check } from "./check-BFfFFZZu.js";
import { t as CircleCheck } from "./circle-check-DoVrqruV.js";
import { t as LoaderCircle } from "./loader-circle-CdtlPMRw.js";
import { t as Minus } from "./minus-jjDOQ6-9.js";
import { t as Percent } from "./percent-BlfOYvA_.js";
import { t as RotateCcw } from "./rotate-ccw-DB3zy8KA.js";
import { t as Trash2 } from "./trash-2-D6E37i_K.js";
import { t as User } from "./user-DLTIgJdv.js";
import { t as X } from "./x-BQUS0s1U.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { C as Plus, I as toast, N as Building2, T as LogOut, a as formatUnitPrice, c as SheetDescription, k as ChevronRight, l as SheetHeader, o as Sheet, s as SheetContent, t as formatCurrency, u as SheetTitle, w as Package, x as Search } from "./app-FcS__GHb.js";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, r as DialogDescription, t as Dialog } from "./dialog-DcxXwhj1.js";
import { n as getCustomUnitOptions, r as getUnit } from "./units-DXjklXY_.js";
import { i as resolveTendered, n as PaymentSummary, r as computeTenderSummary } from "./ConfirmDialog-Cwdv5S8e.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var EllipsisVertical = createLucideIcon("ellipsis-vertical", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "1",
		key: "41hilf"
	}],
	["circle", {
		cx: "12",
		cy: "5",
		r: "1",
		key: "gxeob9"
	}],
	["circle", {
		cx: "12",
		cy: "19",
		r: "1",
		key: "lyex9k"
	}]
]);
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Keyboard = createLucideIcon("keyboard", [
	["path", {
		d: "M10 8h.01",
		key: "1r9ogq"
	}],
	["path", {
		d: "M12 12h.01",
		key: "1mp3jc"
	}],
	["path", {
		d: "M14 8h.01",
		key: "1primd"
	}],
	["path", {
		d: "M16 12h.01",
		key: "1l6xoz"
	}],
	["path", {
		d: "M18 8h.01",
		key: "emo2bl"
	}],
	["path", {
		d: "M6 8h.01",
		key: "x9i8wu"
	}],
	["path", {
		d: "M7 16h10",
		key: "wp8him"
	}],
	["path", {
		d: "M8 12h.01",
		key: "czm47f"
	}],
	["rect", {
		width: "20",
		height: "16",
		x: "2",
		y: "4",
		rx: "2",
		key: "18n3k1"
	}]
]);
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Pause = createLucideIcon("pause", [["rect", {
	x: "14",
	y: "3",
	width: "5",
	height: "18",
	rx: "1",
	key: "kaeet6"
}], ["rect", {
	x: "5",
	y: "3",
	width: "5",
	height: "18",
	rx: "1",
	key: "1wsw3u"
}]]);
//#endregion
//#region resources/js/lib/product-adapter.ts
/**
* Calculate the cost for a specific selling unit.
* Spreads the purchase cost across base units, then multiplies by the
* selling unit's quantity.
*
* @example For a product with purchaseConfig: { cost: 750, quantity: 100 }
*          and a selling unit with quantity: 10
*          → costPerBaseUnit = 750 / 100 = 7.5
*          → sellingUnitCost = 7.5 * 10 = 75
*/
function calculateSellingUnitCost(product, sellingUnitId) {
	const su = product.sellingUnits.find((u) => u.id === sellingUnitId);
	if (!su) return 0;
	if (!product.purchaseConfig) return 0;
	return product.purchaseConfig.cost / product.purchaseConfig.quantity * su.quantity;
}
function calculateMargin(salePrice, cost) {
	const profit = salePrice - cost;
	return {
		profit,
		marginPercent: salePrice > 0 ? profit / salePrice * 100 : 0
	};
}
/**
* Get the default selling unit for a product.
* Returns the one marked isDefault, or the first one in the array.
*/
function getDefaultSellingUnit(product) {
	return product.sellingUnits.find((u) => u.isDefault) || product.sellingUnits[0];
}
//#endregion
//#region resources/js/features/mobile/MobileBottomSheet.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
/**
* Bottom sheet for mobile contextual surfaces.
*
* A thin presentation wrapper over the existing Sheet primitive (which is
* already built on Base UI and animated) — deliberately not a second overlay
* system, and not a Vaul replacement. The sheet is capped to the visible
* viewport so content scrolls inside the sheet while the page behind it stays
* put.
*/
function MobileBottomSheet({ open, onOpenChange, title, description, children, bodyClassName, className, showCloseButton = true }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			side: "bottom",
			showCloseButton,
			className: cn("max-h-[85vh] max-h-[85dvh] gap-0 rounded-t-2xl p-0", className),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex justify-center pt-2.5 pb-1",
					"aria-hidden": "true",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-1 w-10 rounded-full bg-muted-foreground/25" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetHeader, {
					className: "px-4 pb-2 pt-1 text-left",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, {
						className: "text-base",
						children: title
					}), description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetDescription, {
						className: "text-xs",
						children: description
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-4", "pb-[calc(1rem+var(--safe-bottom))]", bodyClassName),
					children
				})
			]
		})
	});
}
//#endregion
//#region resources/js/features/mobile/MobileActionSheet.tsx
/**
* List of contextual actions in a bottom sheet.
*
* Business-specific actions are supplied by the caller — this component never
* knows what a product, contact or transaction is.
*/
function MobileActionSheet({ open, onOpenChange, title, description, actions }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(MobileBottomSheet, {
		open,
		onOpenChange,
		title,
		description,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "space-y-1.5",
			children: actions.map((action) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				disabled: action.disabled,
				onClick: () => {
					if (action.disabled) return;
					onOpenChange(false);
					action.onSelect();
				},
				className: cn("flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium transition-colors", "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", action.destructive ? "text-destructive hover:bg-destructive/10" : "text-foreground hover:bg-muted", action.disabled && "pointer-events-none opacity-50"),
				children: [action.icon && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "shrink-0 [&_svg]:size-4",
					children: action.icon
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block truncate",
						children: action.label
					}), action.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mt-0.5 block truncate text-xs font-normal text-muted-foreground",
						children: action.description
					})]
				})]
			}) }, action.label))
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			onClick: () => onOpenChange(false),
			className: "mt-2 w-full rounded-lg border border-border py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
			children: "Cancel"
		})]
	});
}
//#endregion
//#region resources/js/features/mobile/MobileStickyActions.tsx
/**
* Fixed bottom action bar for mobile forms and workflows.
*
* Sits above the on-screen keyboard using the --kb-inset variable published by
* AppLayout (M1), and above the home indicator using --safe-bottom.
*
* The bar itself is sm:hidden. It is a `fixed inset-x-0 bottom-0` surface, so
* without the breakpoint it rendered on desktop too and covered the real
* payment panel underneath it — the two layouts appeared together.
*/
function MobileStickyActions({ children, className, standalone = false, hidden = false }) {
	const paddingY = standalone ? "calc(0.75rem + var(--safe-bottom))" : "0.75rem";
	const barRef = (0, import_react.useRef)(null);
	const [spacerHeight, setSpacerHeight] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const bar = barRef.current;
		if (!bar) return;
		const measure = () => setSpacerHeight(bar.offsetHeight);
		measure();
		window.addEventListener("resize", measure);
		return () => window.removeEventListener("resize", measure);
	}, []);
	const fallbackHeight = standalone ? "calc(3.3125rem + var(--safe-bottom))" : "3.25rem";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: barRef,
		className: cn("fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur sm:hidden", "px-4 pt-3", hidden && "hidden", className),
		style: {
			paddingBottom: paddingY,
			marginBottom: "var(--kb-inset)"
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex items-center gap-2",
			children
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "sm:hidden",
		"aria-hidden": "true",
		style: { height: hidden ? 0 : spacerHeight ?? fallbackHeight }
	})] });
}
//#endregion
//#region resources/js/features/mobile/MobileFormField.tsx
/**
* Consistent label / description / error wrapper for mobile forms.
*
* Presentation only: it does not validate, and it does not replace the existing
* request classes or error props. Pass the same message the backend returns.
*/
function MobileFormField({ htmlFor, label, description, error, required, disabled, children, className }) {
	const describedBy = [description ? `${htmlFor}-description` : null, error ? `${htmlFor}-error` : null].filter(Boolean).join(" ") || void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("space-y-1.5", disabled && "opacity-60", className),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				htmlFor,
				className: "flex items-center gap-1 text-xs font-medium text-foreground",
				children: [label, required && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-destructive",
					"aria-hidden": "true",
					children: "*"
				})]
			}),
			description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				id: `${htmlFor}-description`,
				className: "text-[11px] text-muted-foreground",
				children: description
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"data-describedby": describedBy,
				children
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				id: `${htmlFor}-error`,
				role: "alert",
				className: "text-[11px] font-medium text-destructive",
				children: error
			})
		]
	});
}
//#endregion
//#region resources/js/features/mobile/MobileNumberInput.tsx
/**
* Number input tuned for mobile keyboards.
*
* Deliberately has no stepper: quantity increments are unit-dependent
* (`domain/products/unit-stepping.ts`) and belong to the caller, not to a
* generic presentation component. `inputMode` gives the right keypad without the
* `type="number"` spinner or iOS zoom-on-focus.
*/
function MobileNumberInput({ id, value, onChange, inputMode = "decimal", prefix, suffix, disabled, readOnly, placeholder, className, "aria-invalid": ariaInvalid }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("flex h-11 items-center gap-1.5 rounded-lg border border-input bg-transparent px-3", "focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30", "aria-[invalid=true]:border-destructive", disabled && "cursor-not-allowed bg-input/50 opacity-60", className),
		"aria-invalid": ariaInvalid,
		children: [
			prefix && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "shrink-0 text-sm text-muted-foreground",
				children: prefix
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				id,
				type: "text",
				inputMode,
				autoComplete: "off",
				enterKeyHint: "done",
				value,
				onChange: (event) => onChange(event.target.value),
				disabled,
				readOnly,
				placeholder,
				"aria-invalid": ariaInvalid,
				className: "h-full w-full min-w-0 bg-transparent text-base tabular-nums outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed md:text-sm"
			}),
			suffix && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "shrink-0 text-sm text-muted-foreground",
				children: suffix
			})
		]
	});
}
//#endregion
//#region resources/js/features/mobile/MobileEmptyState.tsx
/** Shared empty state so lists and pickers don't each invent their own. */
function MobileEmptyState({ icon, title, description, actionLabel, onAction, secondaryLabel, onSecondary, className, compact = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("flex flex-col items-center justify-center text-center", compact ? "py-6" : "py-12", className),
		children: [
			icon && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-3 flex items-center justify-center text-muted-foreground/50 [&_svg]:size-9",
				children: icon
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-medium text-foreground",
				children: title
			}),
			description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 max-w-[28ch] text-xs text-muted-foreground",
				children: description
			}),
			(actionLabel || secondaryLabel) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex flex-wrap items-center justify-center gap-2",
				children: [actionLabel && onAction && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "touch",
					onClick: onAction,
					children: actionLabel
				}), secondaryLabel && onSecondary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "touch",
					variant: "outline",
					onClick: onSecondary,
					children: secondaryLabel
				})]
			})
		]
	});
}
//#endregion
//#region resources/js/features/mobile/MobileLoadingState.tsx
/**
* Loading placeholder sized so it matches the content it replaces; using the
* same row height avoids the layout shift a centred spinner causes.
*/
function MobileLoadingState({ variant = "rows", rows = 4, label = "Loading", compact = false, className }) {
	if (variant === "spinner") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("flex items-center justify-center gap-2 text-muted-foreground", compact ? "py-6" : "py-12", className),
		role: "status",
		"aria-live": "polite",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
			className: "size-4 animate-spin",
			"aria-hidden": "true"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs",
			children: label
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("space-y-2", className),
		role: "status",
		"aria-live": "polite",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "sr-only",
			children: label
		}), Array.from({ length: rows }).map((_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: cn("animate-pulse rounded-lg border border-border bg-muted/40", compact ? "h-10" : "h-14"),
			"aria-hidden": "true"
		}, index))]
	});
}
//#endregion
//#region resources/js/features/mobile/MobilePageContainer.tsx
/**
* Consistent page padding for mobile screens.
*
* Does not introduce a scroll container: scrolling stays with the app shell's
* <main> (M1), so pages cannot end up with nested scrollers.
*/
function MobilePageContainer({ children, className, withStickyActions = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("px-4 py-4 sm:px-6 lg:px-8", withStickyActions && "pb-[calc(3.75rem+var(--kb-inset))]", className),
		children
	});
}
//#endregion
//#region resources/js/features/mobile/MobileListItem.tsx
var rowClass = "flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
/**
* One tappable row. Rendered as a link when `href` is given, otherwise a button,
* so the interactive element is always semantically correct and at least 44px
* tall. Long titles truncate rather than forcing horizontal scroll.
*/
function MobileListItem({ title, subtitle, leading, trailing, badge, href, onClick, className, showChevron = false, role, "aria-selected": ariaSelected }) {
	const content = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		leading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "shrink-0",
			children: leading
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "min-w-0 flex-1",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block truncate text-sm font-medium text-foreground",
					children: title
				}),
				subtitle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mt-0.5 block truncate text-xs text-muted-foreground",
					children: subtitle
				}),
				badge && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mt-1 block",
					children: badge
				})
			]
		}),
		trailing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "shrink-0",
			children: trailing
		}),
		showChevron && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
			className: "size-4 shrink-0 text-muted-foreground/40",
			"aria-hidden": "true"
		})
	] });
	const classes = cn(rowClass, "min-h-11", className);
	if (href) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link_default, {
		href,
		className: classes,
		role,
		"aria-selected": ariaSelected,
		children: content
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick,
		className: classes,
		role,
		"aria-selected": ariaSelected,
		children: content
	});
}
//#endregion
//#region resources/js/features/mobile/ResponsiveFormSurface.tsx
/**
* The mobile breakpoint, in CSS pixels. Mirrors Tailwind's `sm`.
*/
var MOBILE_BREAKPOINT = 640;
/**
* Read the viewport width once and keep it in sync.
*
* The breakpoint is needed in JavaScript (not only in CSS) because the two
* presentations are different components: a bottom sheet on a phone and a
* centred dialog on a desktop. Rendering both and hiding one with CSS would
* duplicate every form and leave two live copies of the same state.
*/
function useIsMobile() {
	const [isMobile, setIsMobile] = (0, import_react.useState)(() => {
		if (typeof window === "undefined") return false;
		return window.innerWidth < MOBILE_BREAKPOINT;
	});
	(0, import_react.useEffect)(() => {
		const onResize = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
		onResize();
		window.addEventListener("resize", onResize);
		return () => window.removeEventListener("resize", onResize);
	}, []);
	return isMobile;
}
/**
* One form surface, presented the way the screen size wants it.
*
* The runtime customer/supplier/product forms previously rendered as a mobile
* bottom sheet at every width, because `MobileBottomSheet` is built on a sheet
* whose `side="bottom"` variant has no `sm:` breakpoint. On a desktop that put
* a phone-shaped panel at the bottom of the screen while every other overlay
* on the page was a centred dialog.
*
* This component picks the presentation instead:
* - phone: the existing bottom sheet, scrolling internally, clear of the
*   on-screen keyboard
* - desktop: a centred dialog, so the transaction behind it stays visible
*
* The form itself is written once and rendered by both.
*/
function ResponsiveFormSurface({ open, onOpenChange, title, description, children, footer, bodyClassName }) {
	if (useIsMobile()) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileBottomSheet, {
		open,
		onOpenChange,
		title,
		description,
		bodyClassName,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3 pb-2",
			children: [children, footer]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-md gap-0 p-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, {
				className: "p-5 pb-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
					className: "text-base",
					children: title
				}), description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
					className: "text-xs",
					children: description
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3",
					children
				}), footer]
			})]
		})
	});
}
//#endregion
//#region resources/js/features/billing/MobileCartActions.tsx
/**
* Cart-level actions for the mobile checkout bar: discount, hold, clear.
*
* These exist in the desktop summary/panel but were absent on mobile, which
* meant a phone cashier could not discount or hold a sale at all.
*
* The strip is `flex-1 min-w-0`: it takes the room the total and the primary
* button leave behind and scrolls internally. It used to be `w-full`, which
* made it claim the whole bar and pushed the total and the Pay button off the
* right edge, so they overlapped each other at 360px.
*/
function MobileCartActions({ discount, onDiscount, onHold, onClear }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: onDiscount,
				className: "flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Percent, { className: "size-3.5" }), discount > 0 ? formatCurrency(discount) : "Discount"]
			}),
			onHold && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: onHold,
				className: "flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-3.5" }), " Hold"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onClear,
				"aria-label": "Clear cart",
				className: "flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5" })
			})
		]
	});
}
//#endregion
//#region resources/js/domain/transactions/cart-domain.ts
function computeLineGrossTotal(quantity, unitPrice) {
	return quantity * unitPrice;
}
function computeSubtotal(lineTotals) {
	return lineTotals.reduce((sum, t) => sum + t, 0);
}
function computeCartDiscount(subtotal, percent) {
	return Math.round(subtotal * (Math.min(percent, 100) / 100));
}
function computeGrandTotal(subtotal, discount) {
	return Math.max(0, subtotal - discount);
}
//#endregion
//#region resources/js/domain/transactions/line-discount.ts
var NO_LINE_DISCOUNT = {
	mode: "pct",
	value: 0
};
function isLineDiscounted(discount) {
	return !!discount && discount.value > 0;
}
/**
* The rupee amount a line discount takes off a line.
*
* The percentage and the flat amount are alternatives, so the cashier is never
* applying both to one line at once — that would make "5% plus Rs 50" mean
* something different on every screen.
*/
function computeLineDiscountAmount(grossTotal, discount) {
	if (!discount || discount.value <= 0 || grossTotal <= 0) return 0;
	if (discount.mode === "pct") return Math.min(Math.round(grossTotal * (Math.min(discount.value, 100) / 100)), grossTotal);
	return Math.min(Math.round(discount.value * 100) / 100, grossTotal);
}
/** The line total after its discount, never negative. */
function computeDiscountedLineTotal(grossTotal, discount) {
	return Math.max(0, Math.round((grossTotal - computeLineDiscountAmount(grossTotal, discount)) * 100) / 100);
}
/** What the discount is, for a compact cell. */
function describeLineDiscount(discount) {
	if (!isLineDiscounted(discount)) return "—";
	return discount.mode === "pct" ? `${discount.value}%` : `Rs ${discount.value}`;
}
//#endregion
//#region resources/js/domain/products/unit-quantity.ts
/**
* Quantity handling when an operator switches a line to a different unit.
*
* The quantity typed is in whatever unit was selected at the time, so the same
* number must not silently carry over to a unit of a different size: 2 packs of
* 10kg becoming 2 grams drops stock by 99.99% with no warning.
*/
/**
* Keep the amount of product constant while changing units.
*
* @param quantity   The number currently displayed.
* @param fromFactor How many base units one old unit held.
* @param toFactor   How many base units one new unit holds.
*/
function convertQuantityOnUnitChange(quantity, fromFactor, toFactor) {
	if (!Number.isFinite(quantity) || quantity <= 0) return quantity;
	if (!Number.isFinite(fromFactor) || !Number.isFinite(toFactor)) return quantity;
	if (fromFactor <= 0 || toFactor <= 0) return quantity;
	const converted = quantity * fromFactor / toFactor;
	if (!Number.isFinite(converted) || converted <= 0) return quantity;
	return roundQuantity(converted);
}
/** Trim float noise (0.30000000000000004) without losing real precision. */
function roundQuantity(value) {
	return Math.round((value + Number.EPSILON) * 1e6) / 1e6;
}
//#endregion
//#region resources/js/domain/products/unit-stepping.ts
/**
* Units that are smaller than the base unit of their measurement type.
*
* Stepping one of these by one is tedious — nobody weighs out 1 g at a time on
* a 20 kg sale — so they move in tens.
*/
var SMALL_UNIT_IDS = /* @__PURE__ */ new Set([
	"__custom_gram",
	"__custom_ml",
	"__custom_cm"
]);
/**
* Custom units that are the same size as the base unit.
*
* `__custom_kg` on a product stocked in kilograms is a kilogram, not a
* fine-grained amount of one. The old rule stepped every `__custom_` id by
* 0.1, which made a kilogram line creep up in tenths and accumulate float
* drift (1.1 → 1.2000000000000002 → 1.3000000000000003) into the quantity that
* is posted to the server.
*/
var BASE_SIZED_CUSTOM_IDS = /* @__PURE__ */ new Set([
	"__custom_kg",
	"__custom_liter",
	"__custom_meter"
]);
/**
* Quantity increment for a selling unit.
*
* Null-safe: callers pass a unit id that may be absent (a simple product with
* no explicit selling unit), and a bare `.startsWith` on undefined crashed the
* whole POS tree rather than degrading to the base step.
*/
function getIncrementForUnit(unitId) {
	if (!unitId) return 1;
	if (SMALL_UNIT_IDS.has(unitId)) return 10;
	if (BASE_SIZED_CUSTOM_IDS.has(unitId)) return 1;
	if (unitId.startsWith("__custom_")) return .1;
	return 1;
}
/**
* Step for a line, derived from what one unit actually holds.
*
* The unit id alone could not answer this for a real selling unit: its id is a
* number, so everything stepped by 1 — including a 250 g pack, where +1 meant
* +250 g. The factor is the only reliable input.
*
* - a unit worth a whole number of base units is a whole thing (0.5 of a
*   "Pack of 10" is not a thing a shop sells), so step 1
* - units smaller than the base (a gram of a kilogram product) step in 10s
* - anything else fractional steps by 0.1
*
* The id is consulted first only for the genuinely small units: a base-sized
* custom id such as `__custom_kg` must fall through to its factor, or a
* kilogram would step in tenths.
*/
function getStepForLine(fromId, factor) {
	if (fromId && SMALL_UNIT_IDS.has(fromId)) return 10;
	if (typeof factor === "number" && Number.isFinite(factor) && factor > 0) {
		if (Number.isInteger(factor) && factor >= 1) return 1;
		return factor < 1 ? 10 : .1;
	}
	return getIncrementForUnit(fromId);
}
//#endregion
//#region resources/js/domain/products/pricing.ts
function computePricePerBaseUnit(defaultPrice, baseUnitQuantity) {
	if (baseUnitQuantity <= 0) return 0;
	return defaultPrice / baseUnitQuantity;
}
/**
* The price of one custom measurement unit.
*
* The result is rounded to six decimals, not four: the unit price is
* multiplied by the quantity to get the line total, so precision lost here is
* multiplied too. At four decimals a gram of an Rs 799.83/kg product became
* 0.7998, and 1 000 g then cost Rs 799.80 instead of Rs 799.83 — the same
* product priced differently depending on the unit it was sold in.
*
* Money is still rounded to two decimals, but only at the line total, where it
* is a financial boundary rather than an input to one.
*/
function computeCustomUnitPrice(pricePerBase, factor) {
	const raw = pricePerBase * factor;
	return Math.round(raw * 1e6) / 1e6;
}
//#endregion
//#region resources/js/domain/products/unit-selection.ts
/**
* The measurement options that belong to a base unit (grams, kilograms, …).
*
* These are the only units that can be converted freely: a selling unit is a
* fixed pack, while a gram of a product is the same product in a smaller
* amount.
*/
function measurementChoices(baseUnitId, pricePerBase) {
	return getCustomUnitOptions(baseUnitId).map((option) => ({
		id: option.id,
		label: option.label,
		factor: option.factor,
		custom: true,
		price: computeCustomUnitPrice(pricePerBase, option.factor)
	}));
}
/**
* Build the unit options for a line, in display order.
*
* `primary` is the set of real units the transaction offers — a product's
* selling units on a sale, the purchase pack on a purchase. The base unit and
* the measurement options are added on top when they add something the
* primary set does not already cover.
*
* Only units that can be expressed in the saved payload are offered. A sale
* posts `selling_unit_id` or `custom_unit_id`, so a "per base unit" choice is
* only meaningful when a selling unit already holds one base unit; the
* measurement options cover the weight/volume/length case.
*/
function buildUnitChoices({ primary, baseUnitId, baseUnitName, includeBaseUnit = false, defaultUnit }) {
	const choices = primary.map((choice) => ({
		id: choice.id,
		label: choice.label,
		factor: choice.factor > 0 ? choice.factor : 1,
		price: choice.price
	}));
	const anchor = defaultUnit ?? primary.find((c) => c.factor > 0);
	const anchorPrice = anchor ? anchor.price : 0;
	const anchorFactor = anchor ? "quantity" in anchor ? anchor.quantity : anchor.factor : 0;
	const pricePerBase = anchor && anchorFactor > 0 ? computePricePerBaseUnit(anchorPrice, anchorFactor) : 0;
	const primaryHoldsOneBaseUnit = primary.some((c) => Math.abs(c.factor - 1) < 1e-9);
	if (includeBaseUnit && !primaryHoldsOneBaseUnit) choices.push({
		id: baseUnitId,
		label: `Per ${baseUnitName}`,
		factor: 1,
		price: pricePerBase
	});
	for (const option of measurementChoices(baseUnitId, pricePerBase)) if (!choices.some((c) => c.label === option.label && Math.abs(c.factor - option.factor) < 1e-9)) choices.push(option);
	return choices;
}
/**
* Switch a line to a different unit, keeping the amount of product constant.
*
* 2 packs of 10 kg must become 20 000 grams, not 2 grams. The conversion is
* the same one the server applies, so the payload matches what is displayed.
*/
function switchUnit(state, choice) {
	const quantity = convertQuantityOnUnitChange(state.quantity, state.factor, choice.factor);
	const price = Number.isFinite(choice.price) ? choice.price : state.price;
	return {
		unitId: choice.id,
		quantity,
		factor: choice.factor,
		price,
		label: choice.label
	};
}
/**
* The quantity step for a line, derived from what one unit actually holds.
*/
function stepForChoice(choice) {
	return getStepForLine(choice.id, choice.factor);
}
/** The display name of a unit id, falling back to the id itself. */
function baseUnitName(unitId) {
	return getUnit(unitId)?.name ?? unitId;
}
//#endregion
//#region resources/js/features/transactions/keyboard/useKeyboardShortcuts.ts
/** Where a keystroke came from. Global shortcuts must respect all of these. */
function isTextEntryTarget(target) {
	if (!(target instanceof HTMLElement)) return false;
	const tag = target.tagName;
	if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
	return target.isContentEditable;
}
/**
* True when any modal surface is open: those own Escape and Enter while
* visible.
*
* The dialogs and sheets are built on Base UI, which publishes the open state
* as `data-open` (and `data-closed` when shut). The previous check looked for
* `data-state="open"`, an attribute this codebase never produced, so the guard
* was always false and a shortcut could fire from inside a dialog.
*/
function hasOpenSurface() {
	if (typeof document === "undefined") return false;
	return document.querySelector("[role=\"dialog\"][data-open]") !== null || document.querySelector("[role=\"alertdialog\"][data-open]") !== null || document.querySelector("[role=\"dialog\"][data-state=\"open\"]") !== null || document.querySelector("[role=\"alertdialog\"][data-state=\"open\"]") !== null;
}
/**
* One keyboard layer for POS and Purchase Bill.
*
* The previous handler was an unguarded window listener: Ctrl+Enter fired while
* the cashier was typing an amount, inside an open dialog, and simultaneously
* with the search box's own Enter handling. Every global key here is checked
* against text entry and open overlays first, and function keys are ignored
* while the operator is typing so they never steal a keystroke from a field.
*/
function useKeyboardShortcuts({ onConfirm, onFocusSearch, onFocusParty, onFocusQuantity, onFocusPayment, enabled = true }) {
	(0, import_react.useEffect)(() => {
		if (!enabled) return;
		const handler = (e) => {
			const inTextEntry = isTextEntryTarget(e.target);
			const surfaceOpen = hasOpenSurface();
			const functionKeys = {
				F2: onFocusSearch,
				F3: onFocusParty,
				F4: onFocusQuantity,
				F9: onFocusPayment
			};
			if (functionKeys[e.key]) {
				if (surfaceOpen) return;
				if (inTextEntry && e.key !== "F9") return;
				e.preventDefault();
				functionKeys[e.key]();
				return;
			}
			if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
				if (surfaceOpen) return;
				if (!onConfirm) return;
				e.preventDefault();
				onConfirm();
			}
		};
		window.addEventListener("keydown", handler);
		return () => window.removeEventListener("keydown", handler);
	}, [
		enabled,
		onConfirm,
		onFocusSearch,
		onFocusParty,
		onFocusQuantity,
		onFocusPayment
	]);
}
//#endregion
//#region resources/js/features/transactions/keyboard/ShortcutHint.tsx
/**
* A small key cap shown beside an action.
*
* Discoverability: a shortcut nobody can see is a shortcut nobody uses. The
* hint sits on the action it belongs to, so it is only shown where it applies.
*/
function ShortcutHint({ keys, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
		className: cn("pointer-events-none hidden items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-flex", className),
		children: keys
	});
}
//#endregion
//#region resources/js/features/products/quick-product.ts
function mapQuickProductResponse(product) {
	const sellingUnits = product?.selling_units ?? product?.sellingUnits ?? [];
	const unit = sellingUnits.find((u) => u.is_default ?? u.isDefault) ?? sellingUnits[0];
	return {
		id: String(product.id),
		name: product.name,
		sku: product.sku ?? "",
		baseUnitId: product.base_unit_id || product.baseUnitId || "piece",
		salePrice: Number(unit?.sale_price ?? unit?.salePrice ?? 0),
		purchaseCost: Number(product.default_purchase_cost ?? product.purchaseCost ?? 0),
		sellingUnits
	};
}
//#endregion
//#region resources/js/features/products/QuickProductSheet.tsx
var DEFAULT_UNIT = "piece";
/**
* Minimal product creation for POS and Purchase Bill: a name is required, the
* server derives the SKU, and stock is never touched. Creating a product mid
* transaction must not require leaving the bill.
*/
function QuickProductSheet({ open, onOpenChange, unitLabel = "Piece", priceLabel = "Selling price", priceKind = "sale", initialName = "", onCreated }) {
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [form, setForm] = (0, import_react.useState)({
		name: "",
		price: ""
	});
	(0, import_react.useEffect)(() => {
		if (open) setForm({
			name: initialName,
			price: ""
		});
	}, [open, initialName]);
	const reset = () => {
		setForm({
			name: "",
			price: ""
		});
		setError(null);
	};
	const submit = async () => {
		if (!form.name.trim()) {
			setError("Name is required");
			return;
		}
		setSaving(true);
		setError(null);
		try {
			const price = parseFloat(form.price) || 0;
			const payload = {
				name: form.name.trim(),
				base_unit_id: DEFAULT_UNIT,
				track_inventory: true,
				selling_units: [{
					name: unitLabel,
					quantity: 1,
					sale_price: priceKind === "sale" ? price : 0,
					is_default: true
				}]
			};
			if (priceKind === "purchase") payload.default_purchase_cost = price;
			const response = await fetch("/inventory", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Accept: "application/json"
				},
				credentials: "same-origin",
				body: JSON.stringify(payload)
			});
			if (!response.ok) {
				const body = await response.json().catch(() => ({}));
				const first = body?.errors ? Object.values(body.errors)[0]?.[0] : body?.message;
				throw new Error(first || "Could not create the product");
			}
			const { product } = await response.json();
			const created = mapQuickProductResponse(product);
			onCreated(created);
			toast.success(`${created.name} added`);
			reset();
			onOpenChange(false);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Could not create the product");
		} finally {
			setSaving(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ResponsiveFormSurface, {
		open,
		onOpenChange: (next) => {
			if (!next) reset();
			onOpenChange(next);
		},
		title: "New product",
		description: "Only the name is required. The current bill is kept and stock is not changed.",
		footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			type: "button",
			className: "mt-4 w-full",
			size: "touch",
			disabled: saving,
			onClick: submit,
			children: [saving && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }), saving ? "Saving…" : "Save product"]
		}),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileFormField, {
			htmlFor: "quick-product-name",
			label: "Product name",
			required: true,
			error: error ?? void 0,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				id: "quick-product-name",
				value: form.name,
				onChange: (e) => setForm((f) => ({
					...f,
					name: e.target.value
				})),
				autoFocus: true,
				className: "h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus:border-ring"
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileFormField, {
			htmlFor: "quick-product-price",
			label: priceLabel,
			description: `Per ${unitLabel.toLowerCase()}. Can be changed on the bill.`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileNumberInput, {
				id: "quick-product-price",
				value: form.price,
				onChange: (v) => setForm((f) => ({
					...f,
					price: v
				})),
				inputMode: "decimal",
				prefix: "Rs."
			})
		})]
	});
}
//#endregion
//#region resources/js/features/products/UnitSelector.tsx
/**
* Adaptive unit control.
*
* - no units, or one unit: plain text, because a dropdown with a single option
*   is a control that can only be got wrong
* - two units: two pills, one tap, no popup
* - three or more: a compact select, which is the only shape that scales
*
* Measurement options (__custom_gram etc.) count towards the threshold: a
* weight product usually has a selling pack plus two custom units.
*/
function UnitSelector({ options, value, onChange, unitLabel, disabled = false, className }) {
	if (options.length === 0) return unitLabel ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("text-xs text-muted-foreground", className),
		children: unitLabel
	}) : null;
	if (options.length === 1) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("text-xs font-medium text-foreground", className),
		children: options[0].label
	});
	if (options.length === 2) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "radiogroup",
		"aria-label": "Unit",
		className: cn("inline-flex rounded-lg border border-input bg-background p-0.5", className),
		children: options.map((option) => {
			const selected = option.id === value;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				role: "radio",
				"aria-checked": selected,
				disabled,
				onClick: () => {
					if (!selected) onChange(option.id);
				},
				className: cn("rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors disabled:opacity-50", selected ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"),
				children: option.label
			}, option.id);
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
		value,
		onChange: (e) => onChange(e.target.value),
		disabled,
		"aria-label": "Unit",
		className: cn("h-8 w-full rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring disabled:opacity-50", className),
		children: options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
			value: option.id,
			children: option.label
		}, option.id))
	});
}
//#endregion
//#region resources/js/features/transactions/cart/LineDiscountEditor.tsx
/**
* Set the discount on a single line.
*
* A line can be discounted by a percentage or by a flat rupee amount, and the
* cashier chooses which — the same choice the whole-bill discount offers. The
* rupee effect of either is shown before it is applied, and the server
* recomputes both, so this is a request rather than the authority.
*/
function LineDiscountEditor({ open, onOpenChange, productName, lineTotal, discount, onApply }) {
	const [mode, setMode] = (0, import_react.useState)(discount.mode);
	const [value, setValue] = (0, import_react.useState)(discount.value ? String(discount.value) : "");
	(0, import_react.useEffect)(() => {
		if (open) {
			setMode(discount.mode);
			setValue(discount.value ? String(discount.value) : "");
		}
	}, [
		open,
		discount.mode,
		discount.value
	]);
	const parsed = parseFloat(value);
	const amount = computeLineDiscountAmount(lineTotal, {
		mode,
		value: Number.isFinite(parsed) ? parsed : 0
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ResponsiveFormSurface, {
		open,
		onOpenChange,
		title: "Line discount",
		description: productName,
		footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-4 flex gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => {
					onApply({
						mode,
						value: 0
					});
					onOpenChange(false);
				},
				className: "h-11 flex-1 rounded-lg border border-border text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
				children: "Clear"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: () => {
					onApply({
						mode,
						value: Number.isFinite(parsed) ? Math.max(0, parsed) : 0
					});
					onOpenChange(false);
				},
				className: "h-11 flex-1 rounded-lg bg-primary text-sm font-semibold text-primary-foreground",
				children: "Apply"
			})]
		}),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					role: "radiogroup",
					"aria-label": "Discount type",
					className: "inline-flex items-center rounded-lg border border-input bg-muted/30 p-0.5",
					children: ["flat", "pct"].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						role: "radio",
						"aria-checked": mode === m,
						onClick: () => setMode(m),
						className: cn("rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors", mode === m ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"),
						children: m === "flat" ? "Rs." : "%"
					}, m))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-muted-foreground",
					children: mode === "flat" ? "Amount off this line" : "Percentage off this line"
				})]
			}), mode === "flat" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileNumberInput, {
				id: "line-discount-amount",
				value,
				onChange: setValue,
				prefix: "Rs.",
				inputMode: "decimal",
				placeholder: "0"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileNumberInput, {
				id: "line-discount-percent",
				value,
				onChange: setValue,
				suffix: "%",
				inputMode: "decimal",
				placeholder: "0"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-1.5 rounded-lg bg-muted/40 p-3 text-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted-foreground",
						children: "Line total"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-semibold tabular-nums",
						children: formatCurrency(lineTotal)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted-foreground",
						children: "Discount"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: cn("font-semibold tabular-nums", amount > 0 && "text-amber-600"),
						children: ["-", formatCurrency(amount)]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between border-t border-border pt-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium",
						children: "After discount"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-bold tabular-nums",
						children: formatCurrency(lineTotal - amount)
					})]
				})
			]
		})]
	});
}
//#endregion
//#region resources/js/features/billing/MobileCartList.tsx
/** Inline quantity editor (tap-to-edit, supports custom values like 0.2 for kg) */
function EditableQty({ value, onSave }) {
	const [editing, setEditing] = (0, import_react.useState)(false);
	const [input, setInput] = (0, import_react.useState)(String(value));
	const ref = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (editing) ref.current?.focus();
	}, [editing]);
	(0, import_react.useEffect)(() => {
		if (!editing) setInput(String(value));
	}, [value, editing]);
	if (editing) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		ref,
		type: "number",
		value: input,
		step: "any",
		onChange: (e) => setInput(e.target.value),
		onBlur: () => {
			const v = parseFloat(input);
			if (!isNaN(v) && v > 0) onSave(v);
			setEditing(false);
		},
		onKeyDown: (e) => {
			if (e.key === "Enter") {
				const v = parseFloat(input);
				if (!isNaN(v) && v > 0) onSave(v);
				setEditing(false);
			}
			if (e.key === "Escape") setEditing(false);
		},
		className: "w-14 h-8 text-center text-sm font-bold rounded-lg border border-primary bg-background outline-none tabular-nums",
		autoFocus: true
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		onClick: () => {
			setEditing(true);
			setInput(String(value));
		},
		className: "w-12 h-8 flex items-center justify-center text-sm font-semibold tabular-nums hover:bg-muted/50 rounded-lg transition-colors border border-dashed border-transparent hover:border-border",
		children: value
	});
}
/** Inline price editor (tap-to-edit) */
function EditablePrice({ value, onSave, label }) {
	const [editing, setEditing] = (0, import_react.useState)(false);
	const [input, setInput] = (0, import_react.useState)(String(value));
	const ref = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (editing) ref.current?.focus();
	}, [editing]);
	(0, import_react.useEffect)(() => {
		if (!editing) setInput(String(value));
	}, [value, editing]);
	if (editing) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-center gap-1",
		children: [label && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs text-muted-foreground",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			ref,
			type: "number",
			value: input,
			onChange: (e) => setInput(e.target.value),
			onBlur: () => {
				const v = parseFloat(input);
				if (!isNaN(v) && v > 0) onSave(v);
				setEditing(false);
			},
			onKeyDown: (e) => {
				if (e.key === "Enter") {
					const v = parseFloat(input);
					if (!isNaN(v) && v > 0) onSave(v);
					setEditing(false);
				}
				if (e.key === "Escape") setEditing(false);
			},
			className: "w-20 h-7 px-2 rounded border border-primary bg-background text-sm font-semibold text-right outline-none tabular-nums",
			autoFocus: true
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		onClick: () => setEditing(true),
		className: "text-sm font-semibold tabular-nums hover:bg-muted/50 px-1.5 py-0.5 rounded transition-colors",
		children: formatUnitPrice(value)
	});
}
/**
* Card-based cart items for mobile (< 640px).
* Supports inline quantity stepper, unit selector, editable price, per-line
* discount, and a contextual action sheet for the rest.
*/
function MobileCartList({ items, costLabel = "Cost", onUpdateQty, onRemove, onChangeUnit, onPriceChange, onDiscountChange, getStep }) {
	const [actionItem, setActionItem] = (0, import_react.useState)(null);
	const [discountItem, setDiscountItem] = (0, import_react.useState)(null);
	if (items.length === 0) return null;
	const actionsFor = (item) => {
		const actions = [];
		if (onDiscountChange) actions.push({
			label: "Set discount",
			description: isLineDiscounted(item.discount) ? `Currently ${item.discount.mode === "pct" ? `${item.discount.value}%` : `Rs ${item.discount.value}`}` : "No discount on this line",
			onSelect: () => setDiscountItem(item)
		});
		actions.push({
			label: "Remove from bill",
			description: item.productName,
			destructive: true,
			onSelect: () => onRemove(item.id)
		});
		return actions;
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3 pb-4",
		children: [
			items.map((item) => {
				const hasUnitOptions = item.sellingUnits && item.sellingUnits.length > 0;
				const step = getStep?.(item) ?? 1;
				const hasLineDiscount = isLineDiscounted(item.discount);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border border-border bg-card overflow-hidden",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start justify-between p-3 pb-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-2.5 min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "size-8 rounded-lg bg-muted flex items-center justify-center shrink-0 mt-0.5",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Package, { className: "size-4 text-muted-foreground" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-sm font-semibold text-foreground leading-snug break-words",
										children: item.productName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-[11px] text-muted-foreground mt-0.5",
										children: [
											item.packName || "Unit",
											item.baseUnitName && ` · ${item.baseUnitName}`,
											hasLineDiscount && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "ml-1 font-medium text-amber-600",
												children: [
													"· ",
													item.discount.mode === "pct" ? `${item.discount.value}%` : `Rs ${item.discount.value}`,
													" off"
												]
											})
										]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex shrink-0 items-center gap-1 ml-2",
								children: [(onDiscountChange || onPriceChange) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setActionItem(item),
									"aria-label": `More actions for ${item.productName}`,
									className: "flex items-center justify-center size-8 rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EllipsisVertical, { className: "size-4" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => onRemove(item.id),
									className: "flex items-center justify-center size-8 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-500 transition-colors",
									"aria-label": `Remove ${item.productName}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5" })
								})]
							})]
						}),
						hasUnitOptions && onChangeUnit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "px-3 pb-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UnitSelector, {
								options: [...item.sellingUnits.map((su) => ({
									id: su.id,
									label: su.name
								})), ...(item.customUnits ?? []).map((cu) => ({
									id: cu.id,
									label: cu.label
								}))],
								value: item.selectedUnitId || "",
								onChange: (unitId) => onChangeUnit(item.productId || item.id, unitId)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between px-3 pb-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => onUpdateQty(item.id, -step),
										className: "flex items-center justify-center size-9 rounded-lg border border-input bg-background text-muted-foreground hover:text-foreground hover:border-ring transition-colors",
										"aria-label": "Decrease quantity",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "size-3.5" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditableQty, {
										value: item.quantity,
										onSave: (v) => onUpdateQty(item.id, v - item.quantity)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										onClick: () => onUpdateQty(item.id, step),
										className: "flex items-center justify-center size-9 rounded-lg border border-input bg-background text-muted-foreground hover:text-foreground hover:border-ring transition-colors",
										"aria-label": "Increase quantity",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" })
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-right",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[10px] text-muted-foreground",
									children: costLabel
								}), onPriceChange ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditablePrice, {
									value: item.unitCost,
									onSave: (v) => onPriceChange(item.productId || item.id, v)
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-sm font-semibold tabular-nums",
									children: formatUnitPrice(item.unitCost)
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: cn("flex items-center justify-between px-3 py-2.5 border-t border-border", hasLineDiscount ? "bg-amber-50/50 dark:bg-amber-500/5" : "bg-muted/30"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted-foreground font-medium",
								children: "Line Total"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-bold text-foreground tabular-nums",
								children: formatCurrency(item.totalCost)
							})]
						})
					]
				}, item.id);
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileActionSheet, {
				open: actionItem !== null,
				onOpenChange: (open) => {
					if (!open) setActionItem(null);
				},
				title: actionItem?.productName ?? "Line actions",
				description: "Choose what to do with this line.",
				actions: actionItem ? actionsFor(actionItem) : []
			}),
			discountItem && onDiscountChange && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LineDiscountEditor, {
				open: discountItem !== null,
				onOpenChange: (open) => {
					if (!open) setDiscountItem(null);
				},
				productName: discountItem.productName,
				lineTotal: discountItem.totalCost,
				discount: discountItem.discount ?? {
					mode: "pct",
					value: 0
				},
				onApply: (discount) => onDiscountChange(discountItem.id, discount)
			})
		]
	});
}
//#endregion
//#region resources/js/features/transactions/payment/PaymentOutcomeSelector.tsx
/**
* What to do with money received beyond the bill.
*
* Two outcomes are possible and the operator has to be told which will
* happen before they confirm:
*
* - Return change: the excess is handed back.
* - Keep as advance: the excess is held on the customer's account against a
*   future bill.
*
* This is a two-way choice, so it is a segmented toggle rather than a pair of
* cards: the amount and the choice sit on one line, and the payment summary
* already shows what the selected outcome does with the money. A big button
* pair pushed the summary out of view and gave the choice more weight than the
* decision deserves.
*
* The control only appears when there is an excess to decide about, so the
* common case is not cluttered by a control that does nothing.
*/
function PaymentOutcomeSelector({ grandTotal, amountPaid, outcome, onOutcomeChange, canHoldAdvance, className }) {
	const tender = computeTenderSummary(resolveTendered(amountPaid, grandTotal), grandTotal, outcome);
	if (tender.received <= tender.applied) return null;
	const excess = tender.received - tender.applied;
	const options = [{
		id: "change",
		label: "Change",
		title: `Hand ${formatCurrency(excess)} back to the customer`
	}];
	if (canHoldAdvance) options.push({
		id: "advance",
		label: "Advance",
		title: `Hold ${formatCurrency(excess)} on the customer's account`
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("flex flex-wrap items-center gap-x-2.5 gap-y-1.5", className),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-xs text-muted-foreground",
				children: [
					"Excess",
					" ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-semibold text-foreground tabular-nums",
						children: formatCurrency(excess)
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "radiogroup",
				"aria-label": "Excess cash outcome",
				className: "inline-flex items-center rounded-lg border border-input bg-muted/30 p-0.5",
				children: options.map((option) => {
					const selected = outcome === option.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						role: "radio",
						"aria-checked": selected,
						title: option.title,
						onClick: () => onOutcomeChange(option.id),
						className: cn("rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors sm:px-2 sm:py-0.5", selected ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"),
						children: option.label
					}, option.id);
				})
			}),
			!canHoldAdvance && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[11px] text-muted-foreground",
				children: "An advance needs a customer to hold it against"
			})
		]
	});
}
//#endregion
//#region resources/js/features/transactions/party/InlinePartyForm.tsx
var COPY = {
	customer: {
		title: "New customer",
		description: "Only the name is required. The current sale is kept.",
		submit: "Save customer",
		noun: "customer"
	},
	supplier: {
		title: "New supplier",
		description: "Only the name is required. The current bill is kept.",
		submit: "Save supplier",
		noun: "supplier"
	}
};
/**
* Create a customer or a supplier from inside a transaction.
*
* Both screens needed the same thing — a name-only party form that posts to
* `/contacts`, keeps the current cart, and selects the new record — but each
* had its own copy. One implementation, one contract, one place for the
* validation errors to be shown.
*
* The server is the authority on company scoping and permissions; this only
* sends the minimum a till needs (a name) and reads back the record it
* created.
*/
function InlinePartyForm({ open, onOpenChange, role, initialName = "", onCreated }) {
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [form, setForm] = (0, import_react.useState)({
		name: "",
		phone: "",
		address: ""
	});
	const copy = COPY[role];
	(0, import_react.useEffect)(() => {
		if (open) setForm({
			name: initialName,
			phone: "",
			address: ""
		});
	}, [open, initialName]);
	const reset = () => {
		setForm({
			name: "",
			phone: "",
			address: ""
		});
		setError(null);
	};
	const submit = async () => {
		if (!form.name.trim()) {
			setError("Name is required");
			return;
		}
		setSaving(true);
		setError(null);
		try {
			const response = await fetch("/contacts", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Accept: "application/json"
				},
				credentials: "same-origin",
				body: JSON.stringify({
					type: "person",
					roles: [role],
					balance_type: role === "supplier" ? "payable" : "receivable",
					name: form.name.trim(),
					phone: form.phone.trim(),
					address: form.address.trim() || null
				})
			});
			if (!response.ok) {
				const body = await response.json().catch(() => ({}));
				const first = body?.errors ? Object.values(body.errors)[0]?.[0] : body?.message;
				throw new Error(first || `Could not create the ${copy.noun}`);
			}
			const { contact, duplicate } = await response.json();
			onCreated({
				id: String(contact.id),
				name: contact.name,
				phone: contact.phone || "",
				currentBalance: Number(contact.current_balance ?? 0)
			});
			if (duplicate) toast.info(`${contact.name} is already in your contacts — selected for you.`);
			else toast.success(`${contact.name} added`);
			reset();
			onOpenChange(false);
		} catch (e) {
			setError(e instanceof Error ? e.message : `Could not create the ${copy.noun}`);
		} finally {
			setSaving(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ResponsiveFormSurface, {
		open,
		onOpenChange: (next) => {
			if (!next) reset();
			onOpenChange(next);
		},
		title: copy.title,
		description: copy.description,
		footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			type: "button",
			className: "mt-4 w-full",
			size: "touch",
			disabled: saving,
			onClick: submit,
			children: [saving && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }), saving ? "Saving…" : copy.submit]
		}),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileFormField, {
				htmlFor: `new-${role}-name`,
				label: "Name",
				required: true,
				error: error ?? void 0,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					id: `new-${role}-name`,
					value: form.name,
					onChange: (e) => setForm((f) => ({
						...f,
						name: e.target.value
					})),
					autoFocus: true,
					className: "h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus:border-ring"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileFormField, {
				htmlFor: `new-${role}-phone`,
				label: "Phone",
				description: "Optional",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileNumberInput, {
					id: `new-${role}-phone`,
					value: form.phone,
					onChange: (v) => setForm((f) => ({
						...f,
						phone: v
					})),
					inputMode: "tel"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileFormField, {
				htmlFor: `new-${role}-address`,
				label: "Address",
				description: "Optional",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					id: `new-${role}-address`,
					value: form.address,
					onChange: (e) => setForm((f) => ({
						...f,
						address: e.target.value
					})),
					className: "h-11 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus:border-ring"
				})
			})
		]
	});
}
//#endregion
//#region resources/js/features/transactions/party/PartyPicker.tsx
var ICONS = {
	customer: User,
	supplier: Building2
};
/**
* The customer / supplier picker, shared by POS and Purchase Bill.
*
* Both screens had their own combobox with the same search, list and
* "create" footer, and both were easy to get wrong in the same way. One
* implementation keeps the two transaction screens behaving identically.
*
* The create form opens in place, so the transaction behind it is never lost.
*/
function PartyPicker({ role, value, parties, onChange, onCreated, canCreate = false, placeholder, allowWalkIn = false, walkInLabel = "Walk-in Customer", footer, className, inline = false }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [search, setSearch] = (0, import_react.useState)("");
	const [createOpen, setCreateOpen] = (0, import_react.useState)(false);
	const [createName, setCreateName] = (0, import_react.useState)("");
	const containerRef = (0, import_react.useRef)(null);
	const searchRef = (0, import_react.useRef)(null);
	const Icon = ICONS[role];
	const filtered = (0, import_react.useMemo)(() => {
		const q = search.trim().toLowerCase();
		if (!q) return parties;
		return parties.filter((p) => p.name.toLowerCase().includes(q) || (p.phone || "").includes(q));
	}, [parties, search]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const onPointerDown = (e) => {
			if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
		};
		document.addEventListener("pointerdown", onPointerDown);
		return () => document.removeEventListener("pointerdown", onPointerDown);
	}, [open]);
	(0, import_react.useEffect)(() => {
		if (open) requestAnimationFrame(() => searchRef.current?.focus());
		else setSearch("");
	}, [open]);
	const close = () => {
		setOpen(false);
		setSearch("");
	};
	const startCreate = (name) => {
		setCreateName(name);
		setCreateOpen(true);
		close();
	};
	const handleCreated = (party) => {
		const created = {
			id: party.id,
			name: party.name,
			phone: party.phone,
			currentBalance: party.currentBalance
		};
		onCreated(created);
		onChange(created);
	};
	if (inline) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("space-y-2", className),
		children: [
			parties.length > 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					ref: searchRef,
					type: "text",
					placeholder: `Search ${role === "customer" ? "customers" : "suppliers"}…`,
					value: search,
					onChange: (e) => setSearch(e.target.value),
					className: "h-9 w-full rounded-lg bg-muted pl-8 pr-3 text-xs outline-none"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "max-h-44 overflow-y-auto",
				children: [filtered.map((party) => {
					const isSelected = value?.id === party.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileListItem, {
						role: "option",
						"aria-selected": isSelected,
						title: party.name,
						subtitle: party.phone || void 0,
						leading: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: cn("flex size-7 shrink-0 items-center justify-center rounded-full", isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-3.5" })
						}),
						trailing: isSelected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3.5 shrink-0 text-primary" }) : void 0,
						onClick: () => onChange(party),
						className: cn(isSelected && "bg-primary/10 text-foreground")
					}, party.id);
				}), filtered.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileEmptyState, {
					compact: true,
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-6" }),
					title: `No ${role === "customer" ? "customers" : "suppliers"} found`
				})]
			}),
			canCreate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => startCreate(search.trim()),
				className: "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "truncate",
					children: search.trim() ? `Create ${role} “${search.trim()}”` : `Create ${role}`
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(InlinePartyForm, {
				open: createOpen,
				onOpenChange: setCreateOpen,
				role,
				initialName: createName,
				onCreated: handleCreated
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("relative", className),
		ref: containerRef,
		children: [
			value ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-800 dark:bg-emerald-500/10",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4 shrink-0 text-emerald-600" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "truncate text-sm font-medium",
							children: value.name
						}), value.phone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[10px] text-muted-foreground",
							children: value.phone
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onChange(null),
						"aria-label": "Clear selection",
						className: "flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-red-100 hover:text-red-500",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => setOpen((v) => !v),
				"aria-expanded": open,
				"aria-haspopup": "listbox",
				className: "flex w-full items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-ring",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "truncate",
					children: placeholder ?? `Select ${role}`
				})]
			}),
			open && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "listbox",
				className: "absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-border bg-popover shadow-lg",
				children: [
					allowWalkIn && value && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						role: "option",
						"aria-selected": false,
						onClick: () => {
							onChange(null);
							close();
						},
						className: "flex w-full items-center gap-2 border-b border-border px-3 py-2.5 text-left transition-colors hover:bg-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "size-3.5" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-xs font-medium text-foreground",
							children: walkInLabel
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "text-[10px] text-muted-foreground",
							children: "Reset to an anonymous transaction"
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								ref: searchRef,
								type: "text",
								placeholder: `Search ${role === "customer" ? "customers" : "suppliers"}…`,
								value: search,
								onChange: (e) => setSearch(e.target.value),
								onKeyDown: (e) => {
									if (e.key === "Escape") close();
								},
								className: "h-8 w-full rounded-lg bg-muted pl-8 pr-3 text-xs outline-none"
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "max-h-52 overflow-y-auto",
						children: [filtered.map((party) => {
							const isSelected = value?.id === party.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileListItem, {
								role: "option",
								"aria-selected": isSelected,
								title: party.name,
								subtitle: party.phone || void 0,
								leading: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: cn("flex size-7 shrink-0 items-center justify-center rounded-full", isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "size-3.5" })
								}),
								trailing: isSelected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-3.5 shrink-0 text-primary" }) : void 0,
								onClick: () => {
									onChange(party);
									close();
								},
								className: cn(isSelected && "bg-primary/10 text-foreground")
							}, party.id);
						}), filtered.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileEmptyState, {
							compact: true,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "size-6" }),
							title: `No ${role === "customer" ? "customers" : "suppliers"} found`,
							description: canCreate ? `Create one from what you typed.` : void 0
						})]
					}),
					canCreate && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "border-t border-border p-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => startCreate(search.trim()),
							className: "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: search.trim() ? `Create ${role} “${search.trim()}”` : `Create ${role}`
							})]
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(InlinePartyForm, {
				open: createOpen,
				onOpenChange: setCreateOpen,
				role,
				initialName: createName,
				onCreated: handleCreated
			}),
			footer
		]
	});
}
//#endregion
//#region resources/js/features/billing/MobilePaymentDrawer.tsx
var METHOD_COLORS = {
	cash: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400",
	card: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400",
	transfer: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/10 dark:text-purple-400",
	easypaisa: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400",
	jazzcash: "bg-green-50 text-green-700 border-green-200 dark:bg-emerald-500/10 dark:text-emerald-400"
};
/**
* Slide-up payment drawer for mobile (< 640px).
* Opens when user taps "Proceed to Payment".
*/
function MobilePaymentDrawer({ open, onClose, onConfirm, grandTotal, amountPaid, onAmountChange, paymentMethod, onMethodChange, paymentMethods, confirmLabel, footer, processing = false, partySelected = true, canCredit = false, documentLabel = "Sale", tenderOutcome = "change", onTenderOutcomeChange, canHoldAdvance = false, parties, onPartySelect, onPartyCreated, canCreateParty = false, partyRole = "customer", partyLabel = "Customer" }) {
	const tender = computeTenderSummary(resolveTendered(amountPaid, grandTotal), grandTotal, tenderOutcome);
	const { received: paid, change, advance, outstanding } = tender;
	const isCredit = grandTotal > 0 && tender.applied <= 0;
	const needsParty = outstanding > 0;
	const blockedReason = needsParty && !partySelected ? `Select a ${documentLabel === "Sale" ? "customer" : "supplier"} before leaving a balance` : isCredit && !canCredit && partySelected ? `You are not allowed to record a full credit ${documentLabel.toLowerCase()}` : null;
	const canConfirm = blockedReason === null;
	const actionLabel = confirmLabel ?? (isCredit ? `Complete as Credit ${documentLabel}` : outstanding > 0 ? "Complete with Balance" : `Complete ${documentLabel}`);
	if (!open) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "fixed inset-0 z-50 bg-black/40",
		onClick: onClose
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("fixed bottom-0 left-0 right-0 z-50 bg-background rounded-t-2xl shadow-2xl", "max-h-[calc(85vh_-_var(--kb-inset))] max-h-[calc(85dvh_-_var(--kb-inset))] overflow-y-auto overscroll-contain", "pb-[var(--safe-bottom)]", "mb-[var(--kb-inset)]"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between sticky top-0 bg-background z-10 px-5 pt-3 pb-2 border-b border-border",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-8 h-1 rounded-full bg-muted-foreground/20 mx-auto shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm font-semibold",
					children: "Payment"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: onClose,
				"aria-label": "Close payment",
				className: "flex items-center justify-center size-7 rounded-md hover:bg-muted transition-colors",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-5 space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-xs text-muted-foreground",
						children: "Amount Due"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "text-2xl font-bold text-foreground tabular-nums",
						children: formatCurrency(grandTotal)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "block text-xs font-medium text-muted-foreground mb-2",
					children: "Payment Method"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-3 gap-2",
					children: paymentMethods.map((pm) => {
						const selected = paymentMethod === pm.value;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => onMethodChange(pm.value),
							"aria-pressed": selected,
							className: cn("px-2 py-2.5 rounded-xl border text-xs font-medium transition-all text-center", selected ? `${METHOD_COLORS[pm.value] || "bg-primary/10 text-primary border-primary"} ring-1 ring-inset` : "border-input text-muted-foreground hover:text-foreground hover:border-ring"),
							children: pm.label
						}, pm.value);
					})
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentSummary, {
					grandTotal,
					received: tender.received,
					applied: tender.applied,
					change,
					advance,
					outstanding,
					documentLabel,
					hideTotal: true
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "block text-xs font-medium text-muted-foreground mb-1.5",
						children: "Amount Received"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileNumberInput, {
						id: "mobile-payment-amount",
						value: amountPaid,
						onChange: onAmountChange,
						prefix: "Rs.",
						inputMode: "decimal",
						placeholder: "0"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 grid grid-cols-3 gap-1.5",
						children: [
							{
								label: "Exact",
								value: String(grandTotal)
							},
							{
								label: "Half",
								value: String(Math.ceil(grandTotal / 2))
							},
							{
								label: "No Payment",
								value: "0"
							}
						].map((option) => {
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => onAmountChange(option.value),
								disabled: option.value === "0" && !canCredit,
								className: cn("rounded-lg border border-border py-2 text-xs font-medium transition-colors", "hover:bg-muted disabled:pointer-events-none disabled:opacity-40", String(paid) === option.value && "bg-foreground text-background border-foreground"),
								children: option.label
							}, option.label);
						})
					})
				] }),
				onTenderOutcomeChange && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentOutcomeSelector, {
					grandTotal,
					amountPaid,
					outcome: tenderOutcome,
					onOutcomeChange: onTenderOutcomeChange,
					canHoldAdvance
				}),
				needsParty && !partySelected && parties && onPartySelect && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-500/5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs font-medium text-amber-800 dark:text-amber-300",
							children: [
								"This ",
								documentLabel.toLowerCase(),
								" leaves a balance of",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold tabular-nums",
									children: formatCurrency(outstanding)
								}),
								"."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-0.5 text-[11px] text-amber-700 dark:text-amber-400",
							children: [
								"Choose the ",
								partyLabel.toLowerCase(),
								" it will be collected from, or record it as credit."
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PartyPicker, {
								inline: true,
								role: partyRole,
								value: null,
								parties,
								onChange: onPartySelect,
								onCreated: onPartyCreated ?? (() => {}),
								canCreate: canCreateParty,
								placeholder: `Select ${partyLabel.toLowerCase()}`
							})
						})
					]
				}),
				blockedReason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					role: "alert",
					className: "rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
					children: blockedReason
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					onClick: onConfirm,
					disabled: !canConfirm || processing,
					className: "w-full h-12 text-base font-semibold shadow-sm rounded-xl",
					children: processing ? "Processing..." : actionLabel
				}),
				footer && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex gap-2",
					children: footer
				})
			]
		})]
	})] });
}
//#endregion
//#region resources/js/features/transactions/search/SearchBar.tsx
var TransactionSearchBar = (0, import_react.forwardRef)(function TransactionSearchBar({ search, onSearchChange, showResults, onShowResultsChange, results, onAddProduct, placeholder = "Search product by name or SKU...", onCreateProduct, loading = false }, ref) {
	const inputRef = (0, import_react.useRef)(null);
	const [highlighted, setHighlighted] = (0, import_react.useState)(0);
	(0, import_react.useImperativeHandle)(ref, () => ({ focus: () => inputRef.current?.focus() }), []);
	const handleKeyDown = (e) => {
		if (e.ctrlKey || e.metaKey) return;
		if (!showResults || results.length === 0) return;
		if (e.key === "ArrowDown") {
			e.preventDefault();
			setHighlighted((prev) => (prev + 1) % results.length);
			return;
		}
		if (e.key === "ArrowUp") {
			e.preventDefault();
			setHighlighted((prev) => (prev - 1 + results.length) % results.length);
			return;
		}
		if (e.key === "Enter") {
			e.preventDefault();
			if (results[highlighted]) {
				onAddProduct(results[highlighted]);
				setHighlighted(0);
			}
			return;
		}
		if (e.key === "Escape") {
			onSearchChange("");
			onShowResultsChange(false);
			setHighlighted(0);
		}
	};
	const handleChange = (value) => {
		onSearchChange(value);
		onShowResultsChange(!!value.trim());
		setHighlighted(0);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "px-5 py-3 bg-card shrink-0 relative",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						ref: inputRef,
						type: "text",
						value: search,
						onChange: (e) => handleChange(e.target.value),
						onFocus: () => {
							if (search.trim()) onShowResultsChange(true);
						},
						onBlur: () => {
							setTimeout(() => onShowResultsChange(false), 150);
						},
						onKeyDown: handleKeyDown,
						placeholder,
						className: "w-full h-10 pl-10 pr-14 rounded-lg border border-input bg-background text-sm outline-none focus:border-ring transition-colors"
					}),
					!search && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutHint, {
						keys: "F2",
						className: "pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
					}),
					search && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => {
							onSearchChange("");
							onShowResultsChange(false);
							setHighlighted(0);
							inputRef.current?.focus();
						},
						className: "absolute right-2 top-1/2 -translate-y-1/2 flex items-center justify-center size-6 rounded-md hover:bg-muted text-muted-foreground",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" })
					})
				]
			}),
			showResults && results.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "listbox",
				className: "absolute left-5 right-5 top-full mt-1 z-50 max-h-[min(60vh,20rem)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-popover shadow-lg",
				children: results.map((product, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					role: "option",
					"aria-selected": idx === highlighted,
					onMouseDown: (e) => {
						e.preventDefault();
						onAddProduct(product);
						setHighlighted(0);
					},
					onMouseEnter: () => setHighlighted(idx),
					className: cn("flex items-center gap-3 w-full px-3 py-2.5 text-left transition-colors", idx === highlighted ? "bg-muted" : "hover:bg-muted/50"),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center justify-center size-8 rounded-lg bg-muted text-muted-foreground shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-sm font-medium text-foreground truncate",
								children: product.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-[11px] text-muted-foreground",
								children: [product.sku, product.sellingUnits?.[0] && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									" ",
									"· ",
									product.sellingUnits[0].name,
									" ·",
									" ",
									formatCurrency(product.sellingUnits[0].salePrice ?? 0)
								] })]
							})]
						}),
						idx === highlighted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
							className: "hidden sm:inline-flex items-center px-1 py-0.5 text-[9px] text-muted-foreground bg-muted rounded font-sans",
							children: "⏎"
						})
					]
				}, product.id))
			}),
			showResults && loading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "absolute left-5 right-5 top-full mt-1 z-50 rounded-xl border border-border bg-popover p-3 shadow-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileLoadingState, {
					rows: 3,
					label: "Searching",
					compact: true
				})
			}),
			showResults && !loading && results.length === 0 && search.trim() !== "" && onCreateProduct && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "absolute left-5 right-5 top-full mt-1 z-50 overflow-hidden rounded-xl border border-border bg-popover shadow-lg",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-3 py-2 text-xs text-muted-foreground",
					children: [
						"No product matches “",
						search.trim(),
						"”"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onMouseDown: (e) => {
						e.preventDefault();
						onCreateProduct(search.trim());
					},
					className: "flex w-full items-center gap-2 border-t border-border px-3 py-2.5 text-left text-xs font-medium text-primary transition-colors hover:bg-primary/5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Create “",
						search.trim(),
						"”"
					] })]
				})]
			})
		]
	});
});
//#endregion
//#region resources/js/features/transactions/cart/DiscountInput.tsx
/**
* One discount control, used by both transaction screens and both layouts.
*
* The discount used to be expressed with one state variable that meant
* "percent" on desktop and "rupees" on mobile, so a 10% discount rendered as
* "Rs. 10" under a rupee prefix after a layout switch — and was persisted that
* way. Here the amount and the percentage are separate values with one
* meaning each, and this component is the only place they are related.
*/
function DiscountInput({ subtotal, discount, discountPercent, mode, onModeChange, onDiscountChange, onPercentChange, variant = "inline", className }) {
	const [localPercent, setLocalPercent] = (0, import_react.useState)(discountPercent);
	(0, import_react.useEffect)(() => {
		setLocalPercent(discountPercent);
	}, [discountPercent]);
	const applyPercent = (raw) => {
		setLocalPercent(raw);
		onPercentChange(raw);
		onDiscountChange(computeCartDiscount(subtotal, parseFloat(raw) || 0));
	};
	const applyFlat = (raw) => {
		onDiscountChange(Math.max(0, parseFloat(raw) || 0));
	};
	const modeToggle = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex items-center rounded-lg border border-input bg-muted/30 p-0.5",
		children: ["flat", "pct"].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			onClick: () => onModeChange(m),
			className: cn("px-2 py-0.5 rounded-md text-[11px] font-medium transition-colors", mode === m ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"),
			children: m === "flat" ? "Rs." : "%"
		}, m))
	});
	if (variant === "sheet") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("space-y-3", className),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [modeToggle, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-muted-foreground",
					children: mode === "flat" ? "Amount off" : "Percentage off"
				})]
			}),
			mode === "flat" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileNumberInput, {
				id: "discount-amount",
				value: discount > 0 ? String(discount) : "",
				onChange: applyFlat,
				prefix: "Rs.",
				inputMode: "decimal"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MobileNumberInput, {
				id: "discount-percent",
				value: localPercent,
				onChange: applyPercent,
				suffix: "%",
				inputMode: "decimal"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-4 gap-1.5",
				children: [
					0,
					5,
					10,
					20
				].map((pct) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => {
						onDiscountChange(Math.round(subtotal * (pct / 100) * 100) / 100);
						onPercentChange(pct === 0 ? "" : String(pct));
						setLocalPercent(pct === 0 ? "" : String(pct));
					},
					className: cn("h-10 rounded-lg border border-border text-xs font-medium transition-colors hover:bg-muted", mode === "pct" && localPercent === String(pct) && "border-primary bg-primary/5 text-primary"),
					children: pct === 0 ? "None" : `${pct}%`
				}, pct))
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("flex items-center gap-2", className),
		children: [modeToggle, mode === "flat" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[10px] text-muted-foreground",
				children: "Rs."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: "number",
				value: discount > 0 ? String(discount) : "",
				onChange: (e) => applyFlat(e.target.value),
				placeholder: "0",
				className: "w-20 h-9 px-2 rounded-md border border-input bg-background text-sm text-right outline-none focus:border-ring tabular-nums",
				min: "0"
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: "number",
				value: localPercent,
				onChange: (e) => applyPercent(e.target.value),
				placeholder: "0",
				className: "w-16 h-9 px-2 rounded-md border border-input bg-background text-sm text-right outline-none focus:border-ring tabular-nums",
				min: "0",
				max: "100"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-[10px] text-muted-foreground",
				children: "%"
			})]
		})]
	});
}
//#endregion
//#region resources/js/features/transactions/cart/CartSummary.tsx
function TransactionSummary({ subtotal, discount, discountPercent, discountMode, grandTotal, onDiscountChange, onPercentChange, onDiscountModeChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex justify-end mt-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-72 space-y-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted-foreground",
						children: "Subtotal"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-semibold text-foreground",
						children: formatCurrency(subtotal)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between text-sm gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted-foreground shrink-0",
						children: "Discount"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DiscountInput, {
						subtotal,
						discount,
						discountPercent,
						mode: discountMode,
						onModeChange: onDiscountModeChange,
						onDiscountChange,
						onPercentChange
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between pt-2 border-t border-border",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-base font-bold text-foreground",
						children: "Grand Total"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-lg font-bold text-foreground tabular-nums",
						children: formatCurrency(grandTotal)
					})]
				})
			]
		})
	});
}
//#endregion
//#region resources/js/features/transactions/keyboard/ShortcutHelpDialog.tsx
/**
* The shortcuts that every transaction screen shares.
*
* These are the only ones listed by default, so the reference never advertises
* a key that does nothing. A screen that supports more (a party picker, a
* quantity stepper) passes its own extra entries.
*/
var TRANSACTION_SHORTCUTS = [
	{
		keys: "F2",
		action: "Focus product search"
	},
	{
		keys: "Enter",
		action: "Add the highlighted search result"
	},
	{
		keys: "↑ ↓",
		action: "Move through search results"
	},
	{
		keys: "F9",
		action: "Open payment"
	},
	{
		keys: "Ctrl + Enter",
		action: "Open the confirmation step"
	},
	{
		keys: "Esc",
		action: "Close a dialog or cancel an edit"
	}
];
/** The shortcuts that only apply to a screen with a party picker. */
var PARTY_SHORTCUT = {
	keys: "F3",
	action: "Open the customer / supplier picker"
};
/** The shortcuts that only apply to a screen with a quantity stepper. */
var QUANTITY_SHORTCUT = {
	keys: "F4",
	action: "Edit the quantity of a line"
};
/**
* Compact shortcut reference.
*
* The shortcuts existed but nothing on screen revealed them, so a first-time
* cashier had no way to learn them without reading the source.
*/
function ShortcutHelpDialog({ open, onOpenChange, extra = [], documentLabel = "sale" }) {
	const entries = [...TRANSACTION_SHORTCUTS, ...extra];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-sm gap-0 p-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, {
				className: "p-5 pb-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
					className: "text-base",
					children: "Keyboard shortcuts"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogDescription, {
					className: "text-xs",
					children: [
						"Available while recording a ",
						documentLabel,
						"."
					]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-5 pb-5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dl", {
					className: "space-y-1.5",
					children: entries.map((entry) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
							className: "text-xs text-muted-foreground",
							children: entry.action
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
							className: "inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-foreground",
							children: entry.keys
						}) })]
					}, entry.keys))
				})
			})]
		})
	});
}
//#endregion
//#region resources/js/features/transactions/payment/PaymentPanel.tsx
var DEFAULT_METHODS = [
	{
		id: "cash",
		label: "Cash",
		color: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20"
	},
	{
		id: "card",
		label: "Card",
		color: "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20"
	},
	{
		id: "transfer",
		label: "Transfer",
		color: "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20"
	},
	{
		id: "easypaisa",
		label: "Easypaisa",
		color: "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20"
	},
	{
		id: "jazzcash",
		label: "JazzCash",
		color: "bg-red-50 text-red-700 border-red-200 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20"
	}
];
function PaymentPanel({ paymentMethod, onMethodChange, amountPaid, onAmountChange, grandTotal, methods = DEFAULT_METHODS, cartEmpty, onHold, onClear, onRecord, holdLabel = "Hold", recordLabel = "Record Sale", showHold = true, onQuickPay, processing = false, canCredit = true, documentLabel = "Sale", tenderOutcome = "change", onTenderOutcomeChange, canHoldAdvance = false }) {
	const tender = computeTenderSummary(resolveTendered(amountPaid, grandTotal), grandTotal, tenderOutcome);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "border-t border-border bg-card px-5 py-3 shrink-0",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-x-3 gap-y-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-1.5",
						children: methods.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => onMethodChange(m.id),
							"aria-pressed": paymentMethod === m.id,
							className: cn("px-3 py-1.5 rounded-lg text-xs font-medium border transition-all capitalize", paymentMethod === m.id ? `${m.color} shadow-sm` : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"),
							children: m.label
						}, m.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-muted-foreground whitespace-nowrap",
							children: "Received"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted-foreground",
								children: "Rs."
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								"data-testid": "pos-payment-amount",
								value: amountPaid,
								onChange: (e) => onAmountChange(e.target.value),
								placeholder: String(grandTotal),
								"aria-label": "Amount received",
								className: "w-24 h-9 px-2 rounded-md border border-input bg-background text-sm font-semibold text-right outline-none focus:border-ring tabular-nums",
								min: "0"
							})]
						})]
					}),
					onQuickPay && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => onQuickPay("full"),
								className: cn("px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors border", amountPaid === String(grandTotal) ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20" : "text-muted-foreground hover:text-foreground hover:bg-muted border-transparent"),
								children: "Full"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => onQuickPay("half"),
								className: cn("px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors border", amountPaid === String(Math.ceil(grandTotal / 2)) ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20" : "text-muted-foreground hover:text-foreground hover:bg-muted border-transparent"),
								children: "Half"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => onQuickPay("none"),
								disabled: !canCredit,
								className: cn("px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors border disabled:pointer-events-none disabled:opacity-40", amountPaid === "0" ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20" : "text-muted-foreground hover:text-foreground hover:bg-muted border-transparent"),
								children: "None"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 sm:ml-auto",
						children: [
							showHold && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								size: "sm",
								className: "gap-1.5 h-9",
								disabled: cartEmpty,
								onClick: onHold,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, { className: "size-3.5" }),
									" ",
									holdLabel
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								size: "sm",
								className: "gap-1.5 h-9",
								onClick: onClear,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "size-3.5" }), " Clear"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								className: "gap-1.5 h-9 shadow-sm",
								disabled: cartEmpty || processing,
								onClick: onRecord,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "size-3.5" }),
									" ",
									recordLabel,
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShortcutHint, {
										keys: "Ctrl ⏎",
										className: "ml-1.5 border-primary-foreground/30 bg-primary-foreground/20 text-primary-foreground"
									})
								]
							})
						]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-t border-border pt-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentSummary, {
					variant: "inline",
					grandTotal,
					received: tender.received,
					applied: tender.applied,
					change: tender.change,
					advance: tender.advance,
					outstanding: tender.outstanding,
					documentLabel,
					hideTotal: true
				}), onTenderOutcomeChange && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentOutcomeSelector, {
					grandTotal,
					amountPaid,
					outcome: tenderOutcome,
					onOutcomeChange: onTenderOutcomeChange,
					canHoldAdvance
				})]
			})]
		})
	});
}
//#endregion
//#region resources/js/features/transactions/dialogs/ClearConfirmDialog.tsx
function ConfirmClearDialog({ open, onOpenChange, itemCount, onConfirm }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-sm gap-0 p-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, {
				className: "p-5 pb-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
					className: "text-base",
					children: "Clear Cart?"
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted-foreground",
					children: [
						"Remove all ",
						itemCount,
						" item",
						itemCount > 1 ? "s" : "",
						"? This cannot be undone."
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						className: "flex-1 h-10",
						onClick: () => onOpenChange(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "destructive",
						className: "flex-1 h-10 gap-1.5",
						onClick: onConfirm,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" }), " Clear All"]
					})]
				})]
			})]
		})
	});
}
//#endregion
//#region resources/js/features/transactions/cart/TransactionItemRow.tsx
/**
* One line of a transaction, on the desktop table.
*
* POS and Purchase Bill both show a product, a unit, a quantity and an amount;
* only the labels differ (price vs cost) and only Purchase has a cost. This
* component owns the shared shape so the two screens cannot drift apart.
*/
function TransactionItemRow({ line, index, onQuantityChange, onQuantityInput, onUnitChange, onPriceClick, onDiscountClick, onRemove, canEditPrice = false, canEditDiscount = false, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
		className: cn("border-b border-border transition-colors hover:bg-muted/20", className),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "w-10 px-3 py-2 text-center text-xs text-muted-foreground",
				children: index + 1
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
				className: "min-w-0 px-3 py-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "truncate text-sm font-medium text-foreground",
					children: line.name
				}), line.detail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "truncate text-[10px] text-muted-foreground",
					children: line.detail
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "w-28 px-3 py-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UnitSelector, {
					options: line.units,
					value: line.unitId,
					onChange: onUnitChange
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "w-24 px-3 py-2 text-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-center gap-0.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onQuantityChange(-line.step),
							"aria-label": `Decrease quantity of ${line.name}`,
							className: "flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "size-3" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuantityInput, {
							value: line.quantity,
							step: line.step,
							onCommit: onQuantityInput,
							ariaLabel: `Quantity of ${line.name}`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onQuantityChange(line.step),
							"aria-label": `Increase quantity of ${line.name}`,
							className: "flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-3" })
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "w-24 px-3 py-2 text-right",
				children: canEditPrice && onPriceClick ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onPriceClick,
					className: "rounded px-1.5 py-0.5 text-sm font-semibold tabular-nums transition-colors hover:bg-muted/50",
					title: "Click to edit the price",
					children: formatUnitPrice(line.unitPrice)
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "px-1.5 text-sm font-semibold tabular-nums",
					children: formatUnitPrice(line.unitPrice)
				})
			}),
			onDiscountClick && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "w-20 px-3 py-2 text-right",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onDiscountClick,
					disabled: !canEditDiscount,
					className: cn("rounded px-1.5 py-0.5 text-sm font-semibold tabular-nums transition-colors hover:bg-muted/50 disabled:pointer-events-none disabled:opacity-60", isLineDiscounted(line.discount) ? "text-amber-600" : "text-muted-foreground"),
					title: "Click to set the discount",
					children: describeLineDiscount(line.discount)
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "w-28 px-3 py-2 text-right",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: cn("text-sm font-bold tabular-nums", line.total > 0 ? "text-foreground" : "text-red-500"),
					children: formatCurrency(line.total)
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
				className: "w-10 px-3 py-2 text-center",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: onRemove,
					"aria-label": `Remove ${line.name}`,
					className: "flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-500",
					title: "Remove item",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-3.5" })
				})
			})
		]
	});
}
/**
* The quantity cell.
*
* Controlled by the caller, so the value on screen is always the value in the
* cart — the uncontrolled version drifted out of sync after a unit change.
*/
function QuantityInput({ value, step, onCommit, ariaLabel }) {
	const [editing, setEditing] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(String(value));
	const inputRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (!editing) setDraft(String(value));
	}, [value, editing]);
	(0, import_react.useEffect)(() => {
		if (editing) inputRef.current?.focus();
	}, [editing]);
	const commit = () => {
		const parsed = parseFloat(draft);
		setEditing(false);
		if (!Number.isFinite(parsed) || parsed <= 0 || !onCommit) {
			setDraft(String(value));
			return;
		}
		onCommit(parsed);
	};
	if (editing) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		ref: inputRef,
		type: "number",
		"aria-label": ariaLabel,
		value: draft,
		onChange: (e) => setDraft(e.target.value),
		onBlur: commit,
		onKeyDown: (e) => {
			if (e.key === "Enter") {
				e.preventDefault();
				commit();
			}
			if (e.key === "Escape") {
				e.preventDefault();
				setEditing(false);
				setDraft(String(value));
			}
		},
		className: "h-7 w-16 rounded border border-primary bg-background text-center text-sm font-bold tabular-nums outline-none",
		min: "0.001",
		step: step < 1 ? "0.1" : "1",
		autoFocus: true
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		onClick: () => setEditing(true),
		"aria-label": ariaLabel,
		className: "h-7 w-10 rounded text-center text-sm font-semibold tabular-nums transition-colors hover:bg-muted/50",
		children: value
	});
}
//#endregion
export { MobilePageContainer as A, computeDiscountedLineTotal as C, computeLineGrossTotal as D, computeGrandTotal as E, calculateSellingUnitCost as F, getDefaultSellingUnit as I, Keyboard as L, MobileStickyActions as M, MobileBottomSheet as N, computeSubtotal as O, calculateMargin as P, NO_LINE_DISCOUNT as S, isLineDiscounted as T, baseUnitName as _, QUANTITY_SHORTCUT as a, switchUnit as b, DiscountInput as c, PartyPicker as d, MobileCartList as f, useKeyboardShortcuts as g, ShortcutHint as h, PARTY_SHORTCUT as i, MobileEmptyState as j, MobileCartActions as k, TransactionSearchBar as l, QuickProductSheet as m, ConfirmClearDialog as n, ShortcutHelpDialog as o, LineDiscountEditor as p, PaymentPanel as r, TransactionSummary as s, TransactionItemRow as t, MobilePaymentDrawer as u, buildUnitChoices as v, computeLineDiscountAmount as w, roundQuantity as x, stepForChoice as y };
