import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { t as axios } from "./axios-BBM3yIie.js";
import { t as Check } from "./check-BFfFFZZu.js";
import { t as LoaderCircle } from "./loader-circle-CdtlPMRw.js";
import { t as Trash2 } from "./trash-2-D6E37i_K.js";
import { t as X } from "./x-BQUS0s1U.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { a as useStableCallback, i as useIsoLayoutEffect, r as useButton, t as Button, u as getWindow } from "./button-B1JFs-bT.js";
import { i as NOOP, l as mergeProps, n as useRenderElement, o as useMergedRefs, r as EMPTY_OBJECT, s as formatErrorMessage, u as useRefWithInit } from "./dist-mb6GcJgv.js";
import { l as visuallyHidden, o as useOpenChangeComplete, s as useTransitionStatus, u as visuallyHiddenInput, y as transitionStatusMapping } from "./DialogTitle-NoXw5xxu.js";
import { a as useBaseUiId, f as none, s as createChangeEventDetails } from "./owner-niggY5ON.js";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-B8MYY4ET.js";
import { a as useFieldRootContext, i as useFormContext, n as useControlled, o as fieldValidityMapping, r as useLabelableContext, t as useRegisterFieldControl } from "./useRegisterFieldControl-Ci4-WcKm.js";
//#region node_modules/@base-ui/react/internals/useValueChanged.mjs
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function useValueChanged(value, onChange) {
	const valueRef = import_react.useRef(value);
	const onChangeCallback = useStableCallback(onChange);
	useIsoLayoutEffect(() => {
		if (valueRef.current === value) return;
		onChangeCallback(valueRef.current);
	}, [value, onChangeCallback]);
	useIsoLayoutEffect(() => {
		valueRef.current = value;
	}, [value]);
}
//#endregion
//#region node_modules/@base-ui/react/internals/labelable-provider/useAriaLabelledBy.mjs
/**
* @internal
*/
function useAriaLabelledBy(explicitAriaLabelledBy, labelId, labelSourceRef, enableFallback = true, labelSourceId) {
	const [fallbackAriaLabelledBy, setFallbackAriaLabelledBy] = import_react.useState();
	const generatedLabelId = useBaseUiId(labelSourceId ? `${labelSourceId}-label` : void 0);
	const ariaLabelledBy = explicitAriaLabelledBy ?? labelId ?? fallbackAriaLabelledBy;
	useIsoLayoutEffect(() => {
		const nextAriaLabelledBy = explicitAriaLabelledBy || labelId || !enableFallback ? void 0 : getAriaLabelledBy(labelSourceRef.current, generatedLabelId);
		if (fallbackAriaLabelledBy !== nextAriaLabelledBy) setFallbackAriaLabelledBy(nextAriaLabelledBy);
	});
	return ariaLabelledBy;
}
function getAriaLabelledBy(labelSource, generatedLabelId) {
	const label = findAssociatedLabel(labelSource);
	if (!label) return;
	if (!label.id && generatedLabelId) label.id = generatedLabelId;
	return label.id || void 0;
}
function findAssociatedLabel(labelSource) {
	if (!labelSource) return;
	const parent = labelSource.parentElement;
	if (parent && parent.tagName === "LABEL") return parent;
	const controlId = labelSource.id;
	if (controlId) {
		const nextSibling = labelSource.nextElementSibling;
		if (nextSibling && nextSibling.htmlFor === controlId) return nextSibling;
	}
	const labels = labelSource.labels;
	return labels && labels[0];
}
//#endregion
//#region node_modules/@base-ui/react/field/item/FieldItemContext.mjs
var FieldItemContext = /*#__PURE__*/ import_react.createContext({ disabled: false });
function useFieldItemContext() {
	return import_react.useContext(FieldItemContext);
}
//#endregion
//#region node_modules/@base-ui/react/checkbox-group/CheckboxGroupContext.mjs
var CheckboxGroupContext = /*#__PURE__*/ import_react.createContext(void 0);
function useCheckboxGroupContext(optional = true) {
	const context = import_react.useContext(CheckboxGroupContext);
	if (context === void 0 && !optional) throw new Error(formatErrorMessage(3));
	return context;
}
//#endregion
//#region node_modules/@base-ui/utils/getDefaultFormSubmitter.mjs
/**
* Returns the default button a browser uses for implicit form submission.
*
* This is useful for custom form controls that need to mirror native Enter key behavior.
* Clicking the returned submitter preserves browser semantics such as the submitter's click
* event, `SubmitEvent.submitter`, and submitter-specific attributes.
*
* The function follows the controls exposed by `form.elements`, which includes controls associated
* through the `form` attribute. Disabled submitters can be returned because the default button is
* determined before disabled state is considered; clicking a disabled submitter is a no-op.
*/
function getDefaultFormSubmitter(form) {
	if (!form) return null;
	for (const candidate of form.elements) {
		const tagName = candidate.tagName;
		if (tagName === "BUTTON" || tagName === "INPUT") {
			const button = candidate;
			if (button.type === "submit") return button;
		}
	}
	return null;
}
//#endregion
//#region node_modules/@base-ui/react/checkbox/root/CheckboxRootDataAttributes.mjs
var CheckboxRootDataAttributes = /*#__PURE__*/ function(CheckboxRootDataAttributes) {
	/**
	* Present when the checkbox is checked.
	*/
	CheckboxRootDataAttributes["checked"] = "data-checked";
	/**
	* Present when the checkbox is not checked.
	*/
	CheckboxRootDataAttributes["unchecked"] = "data-unchecked";
	/**
	* Present when the checkbox is in an indeterminate state.
	*/
	CheckboxRootDataAttributes["indeterminate"] = "data-indeterminate";
	/**
	* Present when the checkbox is disabled.
	*/
	CheckboxRootDataAttributes["disabled"] = "data-disabled";
	/**
	* Present when the checkbox is readonly.
	*/
	CheckboxRootDataAttributes["readonly"] = "data-readonly";
	/**
	* Present when the checkbox is required.
	*/
	CheckboxRootDataAttributes["required"] = "data-required";
	/**
	* Present when the checkbox is in a valid state (when wrapped in Field.Root).
	*/
	CheckboxRootDataAttributes["valid"] = "data-valid";
	/**
	* Present when the checkbox is in an invalid state (when wrapped in Field.Root).
	*/
	CheckboxRootDataAttributes["invalid"] = "data-invalid";
	/**
	* Present when the checkbox has been touched (when wrapped in Field.Root).
	*/
	CheckboxRootDataAttributes["touched"] = "data-touched";
	/**
	* Present when the checkbox's value has changed (when wrapped in Field.Root).
	*/
	CheckboxRootDataAttributes["dirty"] = "data-dirty";
	/**
	* Present when the checkbox is checked (when wrapped in Field.Root).
	*/
	CheckboxRootDataAttributes["filled"] = "data-filled";
	/**
	* Present when the checkbox is focused (when wrapped in Field.Root).
	*/
	CheckboxRootDataAttributes["focused"] = "data-focused";
	return CheckboxRootDataAttributes;
}({});
//#endregion
//#region node_modules/@base-ui/react/checkbox/utils/useStateAttributesMapping.mjs
function useStateAttributesMapping(state) {
	return import_react.useMemo(() => ({
		checked(value) {
			if (state.indeterminate) return {};
			if (value) return { [CheckboxRootDataAttributes.checked]: "" };
			return { [CheckboxRootDataAttributes.unchecked]: "" };
		},
		...fieldValidityMapping
	}), [state.indeterminate]);
}
//#endregion
//#region node_modules/@base-ui/react/checkbox/root/CheckboxRootContext.mjs
var CheckboxRootContext = /*#__PURE__*/ import_react.createContext(void 0);
function useCheckboxRootContext() {
	const context = import_react.useContext(CheckboxRootContext);
	if (context === void 0) throw new Error(formatErrorMessage(14));
	return context;
}
//#endregion
//#region node_modules/@base-ui/react/checkbox/root/CheckboxRoot.mjs
var import_jsx_runtime = require_jsx_runtime();
var PARENT_CHECKBOX = "data-parent";
/**
* Represents the checkbox itself.
* Renders a `<span>` element and a hidden `<input>` beside.
*
* Documentation: [Base UI Checkbox](https://base-ui.com/react/components/checkbox)
*/
var CheckboxRoot = /*#__PURE__*/ import_react.forwardRef(function CheckboxRoot(componentProps, forwardedRef) {
	const { checked: checkedProp, className, defaultChecked = false, "aria-labelledby": ariaLabelledByProp, disabled: disabledProp = false, form, id: idProp, indeterminate = false, inputRef: inputRefProp, name: nameProp, onCheckedChange, parent = false, readOnly = false, render, required = false, uncheckedValue, value: valueProp, nativeButton = false, style, ...elementProps } = componentProps;
	const { clearErrors } = useFormContext();
	const { disabled: rootDisabled, name: fieldName, setDirty, setFilled, setFocused, setTouched, state: fieldState, validationMode, validityData, validation: localValidation } = useFieldRootContext();
	const fieldItemContext = useFieldItemContext();
	const { labelId, controlId, registerControlId, getDescriptionProps } = useLabelableContext();
	const groupContext = useCheckboxGroupContext();
	const parentContext = groupContext?.parent;
	const isGroupedWithParent = parentContext && groupContext.allValues;
	const disabled = rootDisabled || fieldItemContext.disabled || groupContext?.disabled || disabledProp;
	const name = fieldName ?? nameProp;
	const value = valueProp ?? name;
	const id = useBaseUiId();
	const parentId = useBaseUiId();
	let inputId = controlId;
	if (isGroupedWithParent) inputId = parent ? parentId : `${parentContext.id}-${value}`;
	else if (idProp) inputId = idProp;
	let groupProps = {};
	if (isGroupedWithParent) {
		if (parent) groupProps = groupContext.parent.getParentProps();
		else if (value) groupProps = groupContext.parent.getChildProps(value);
	}
	const { checked: groupChecked = checkedProp, indeterminate: groupIndeterminate = indeterminate, onCheckedChange: groupOnChange, ...otherGroupProps } = groupProps;
	const groupValue = groupContext?.value;
	const setGroupValue = groupContext?.setValue;
	const defaultGroupValue = groupContext?.defaultValue;
	const controlRef = import_react.useRef(null);
	const controlSourceRef = useRefWithInit(() => Symbol("checkbox-control"));
	const hasRegisteredRef = import_react.useRef(false);
	const { getButtonProps, buttonRef } = useButton({
		disabled,
		native: nativeButton
	});
	const validation = groupContext?.validation ?? localValidation;
	const [checked, setCheckedState] = useControlled({
		controlled: value && groupValue && !parent ? groupValue.includes(value) : groupChecked,
		default: value && defaultGroupValue && !parent ? defaultGroupValue.includes(value) : defaultChecked,
		name: "Checkbox",
		state: "checked"
	});
	const computedChecked = isGroupedWithParent ? Boolean(groupChecked) : checked;
	const computedIndeterminate = isGroupedWithParent ? groupIndeterminate || indeterminate : indeterminate;
	useIsoLayoutEffect(() => {
		if (registerControlId === NOOP) return;
		hasRegisteredRef.current = true;
		registerControlId(controlSourceRef.current, inputId);
	}, [
		inputId,
		registerControlId,
		controlSourceRef
	]);
	import_react.useEffect(() => {
		const controlSource = controlSourceRef.current;
		return () => {
			if (!hasRegisteredRef.current || registerControlId === NOOP) return;
			hasRegisteredRef.current = false;
			registerControlId(controlSource, void 0);
		};
	}, [registerControlId, controlSourceRef]);
	useRegisterFieldControl(controlRef, id, checked, void 0, !groupContext && !disabled, nameProp);
	const inputRef = import_react.useRef(null);
	const mergedInputRef = useMergedRefs(inputRefProp, inputRef, validation.inputRef, validation.registerInput);
	const ariaLabelledBy = useAriaLabelledBy(ariaLabelledByProp, labelId, inputRef, !nativeButton, inputId ?? void 0);
	useIsoLayoutEffect(() => {
		if (inputRef.current) {
			inputRef.current.indeterminate = computedIndeterminate;
			if (checked) setFilled(true);
		}
	}, [
		checked,
		computedIndeterminate,
		setFilled
	]);
	useValueChanged(checked, () => {
		if (groupContext) return;
		clearErrors(name);
		setFilled(checked);
		setDirty(checked !== validityData.initialValue);
		validation.change(checked);
	});
	const inputProps = mergeProps({
		checked,
		disabled,
		form,
		name: parent ? void 0 : name,
		id: nativeButton ? void 0 : inputId ?? void 0,
		required,
		ref: mergedInputRef,
		style: name ? visuallyHiddenInput : visuallyHidden,
		tabIndex: -1,
		type: "checkbox",
		"aria-hidden": true,
		onChange(event) {
			if (event.nativeEvent.defaultPrevented) return;
			if (readOnly) {
				event.preventDefault();
				return;
			}
			const nextChecked = event.currentTarget.checked;
			const details = createChangeEventDetails(none, event.nativeEvent);
			onCheckedChange?.(nextChecked, details);
			if (details.isCanceled) return;
			groupOnChange?.(nextChecked, details);
			if (details.isCanceled) return;
			setCheckedState(nextChecked);
			if (value && groupValue && setGroupValue && !parent && !isGroupedWithParent) {
				const nextGroupValue = nextChecked ? [...groupValue, value] : groupValue.filter((item) => item !== value);
				setGroupValue(nextGroupValue, details);
			}
		},
		onFocus() {
			controlRef.current?.focus();
		}
	}, valueProp !== void 0 ? { value: (groupContext ? checked && valueProp : valueProp) || "" } : EMPTY_OBJECT, getDescriptionProps, (props) => validation.getValidationProps(disabled, props));
	import_react.useEffect(() => {
		if (!parentContext || !value) return;
		const disabledStates = parentContext.disabledStatesRef.current;
		disabledStates.set(value, disabled);
		return () => {
			disabledStates.delete(value);
		};
	}, [
		parentContext,
		disabled,
		value
	]);
	const state = import_react.useMemo(() => ({
		...fieldState,
		checked: computedChecked,
		disabled,
		readOnly,
		required,
		indeterminate: computedIndeterminate
	}), [
		fieldState,
		computedChecked,
		disabled,
		readOnly,
		required,
		computedIndeterminate
	]);
	const stateAttributesMapping = useStateAttributesMapping(state);
	const element = useRenderElement("span", componentProps, {
		state,
		ref: [
			buttonRef,
			controlRef,
			forwardedRef,
			groupContext?.registerControlRef
		],
		props: [
			{
				id: nativeButton ? inputId ?? void 0 : id,
				role: "checkbox",
				"aria-checked": computedIndeterminate ? "mixed" : computedChecked,
				"aria-readonly": readOnly || void 0,
				"aria-required": required || void 0,
				"aria-labelledby": ariaLabelledBy,
				[PARENT_CHECKBOX]: parent ? "" : void 0,
				onFocus() {
					if (!disabled) setFocused(true);
				},
				onBlur() {
					const inputEl = inputRef.current;
					if (!inputEl) return;
					setTouched(true);
					setFocused(false);
					if (validationMode === "onBlur") validation.commit(groupContext ? groupValue : inputEl.checked);
				},
				onKeyDown(event) {
					if (event.key !== "Enter") return;
					event.preventBaseUIHandler();
					if (event.defaultPrevented) return;
					const formToSubmit = inputRef.current?.form ?? null;
					const currentTarget = event.currentTarget;
					const nativeEvent = event.nativeEvent;
					const originalPreventDefault = event.preventDefault;
					const originalNativePreventDefault = nativeEvent.preventDefault;
					let preventDefaultCalledAfterPropagation = false;
					event.preventDefault = () => {
						preventDefaultCalledAfterPropagation = true;
						originalPreventDefault.call(event);
					};
					nativeEvent.preventDefault = () => {
						preventDefaultCalledAfterPropagation = true;
						originalNativePreventDefault.call(nativeEvent);
					};
					originalNativePreventDefault.call(nativeEvent);
					getWindow(currentTarget).queueMicrotask(() => {
						event.preventDefault = originalPreventDefault;
						nativeEvent.preventDefault = originalNativePreventDefault;
						if (!preventDefaultCalledAfterPropagation) getDefaultFormSubmitter(formToSubmit)?.click();
					});
				},
				onClick(event) {
					if (readOnly || disabled) return;
					event.preventDefault();
					const input = inputRef.current;
					if (!input) return;
					input.dispatchEvent(new (getWindow(input)).PointerEvent("click", {
						bubbles: true,
						shiftKey: event.shiftKey,
						ctrlKey: event.ctrlKey,
						altKey: event.altKey,
						metaKey: event.metaKey
					}));
				}
			},
			elementProps,
			otherGroupProps,
			getButtonProps,
			getDescriptionProps,
			(props) => validation.getValidationProps(disabled, props)
		],
		stateAttributesMapping
	});
	return /*#__PURE__*/ (0, import_jsx_runtime.jsxs)(CheckboxRootContext.Provider, {
		value: state,
		children: [
			element,
			!checked && !groupContext && name && !parent && uncheckedValue !== void 0 && /*#__PURE__*/ (0, import_jsx_runtime.jsx)("input", {
				type: "hidden",
				form,
				name,
				value: uncheckedValue,
				disabled
			}),
			/*#__PURE__*/ (0, import_jsx_runtime.jsx)("input", {
				...inputProps,
				suppressHydrationWarning: true
			})
		]
	});
});
//#endregion
//#region node_modules/@base-ui/react/checkbox/indicator/CheckboxIndicator.mjs
/**
* Indicates whether the checkbox is ticked.
* Renders a `<span>` element.
*
* Documentation: [Base UI Checkbox](https://base-ui.com/react/components/checkbox)
*/
var CheckboxIndicator = /*#__PURE__*/ import_react.forwardRef(function CheckboxIndicator(componentProps, forwardedRef) {
	const { render, className, style, keepMounted = false, ...elementProps } = componentProps;
	const rootState = useCheckboxRootContext();
	const rendered = rootState.checked || rootState.indeterminate;
	const { mounted, transitionStatus, setMounted } = useTransitionStatus(rendered);
	const indicatorRef = import_react.useRef(null);
	const state = {
		...rootState,
		transitionStatus
	};
	useOpenChangeComplete({
		open: rendered,
		ref: indicatorRef,
		onComplete() {
			if (!rendered) setMounted(false);
		}
	});
	const stateAttributesMapping = {
		...useStateAttributesMapping(rootState),
		...transitionStatusMapping,
		...fieldValidityMapping
	};
	const shouldRender = keepMounted || mounted;
	const element = useRenderElement("span", componentProps, {
		ref: [forwardedRef, indicatorRef],
		state,
		stateAttributesMapping,
		props: elementProps
	});
	if (!shouldRender) return null;
	return element;
});
//#endregion
//#region resources/js/components/ui/checkbox.tsx
function Checkbox({ className, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckboxRoot, {
		"data-slot": "checkbox",
		className: cn("inline-flex size-4 shrink-0 items-center justify-center rounded border border-input bg-transparent transition-colors outline-none", "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50", "data-[checked]:border-primary data-[checked]:bg-primary data-[checked]:text-primary-foreground", "disabled:cursor-not-allowed disabled:opacity-50", className),
		...props,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckboxIndicator, {
			className: "flex items-center justify-center",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
				className: "size-3",
				strokeWidth: 3
			})
		})
	});
}
//#endregion
//#region resources/js/features/shared/BulkActionBar.tsx
/**
* Sticky toolbar shown only while rows are selected. Actions are supplied by
* the page so each list controls its own permission gating.
*/
function BulkActionBar({ count, onClear, children, className }) {
	if (count === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/95 px-3 py-2 shadow-sm backdrop-blur", className),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "text-xs font-medium text-foreground",
			children: [count, " selected"]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center gap-1.5",
			children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				size: "sm",
				onClick: onClear,
				className: "gap-1.5 h-8 text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-3.5" }), " Clear"]
			})]
		})]
	});
}
//#endregion
//#region resources/js/features/shared/ConfirmActionDialog.tsx
/**
* Generic destructive confirmation. Used by the transaction lists so every
* delete goes through the same prompt instead of a native confirm().
*/
function ConfirmActionDialog({ open, onOpenChange, title, description, confirmLabel = "Delete", processing = false, onConfirm, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-sm gap-0 p-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, {
				className: "p-5 pb-0",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
					className: "text-base",
					children: title
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: description
					}),
					children,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							className: "flex-1 h-10",
							onClick: () => onOpenChange(false),
							disabled: processing,
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "destructive",
							className: "flex-1 h-10 gap-1.5",
							onClick: onConfirm,
							disabled: processing,
							children: [processing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-4 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" }), confirmLabel]
						})]
					})
				]
			})]
		})
	});
}
//#endregion
//#region resources/js/features/shared/use-row-selection.ts
/**
* Row selection for list pages.
*
* IDs are kept in a plain array so they can be posted straight to a bulk
* endpoint. "Select all" only covers the rows currently rendered — the sales
* list is paginated, so selecting across pages would be misleading.
*/
function useRowSelection(rows) {
	const [selected, setSelected] = (0, import_react.useState)([]);
	const toggle = (0, import_react.useCallback)((id) => {
		setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
	}, []);
	const clear = (0, import_react.useCallback)(() => setSelected([]), []);
	const visibleIds = (0, import_react.useMemo)(() => rows.map((r) => r.id), [rows]);
	const active = (0, import_react.useMemo)(() => selected.filter((id) => visibleIds.includes(id)), [selected, visibleIds]);
	const allSelected = visibleIds.length > 0 && active.length === visibleIds.length;
	const toggleAll = (0, import_react.useCallback)(() => {
		setSelected((prev) => {
			return prev.filter((id) => visibleIds.includes(id)).length === visibleIds.length ? [] : visibleIds;
		});
	}, [visibleIds]);
	return {
		selected: active,
		isSelected: (0, import_react.useCallback)((id) => active.includes(id), [active]),
		toggle,
		toggleAll,
		clear,
		allSelected,
		someSelected: active.length > 0
	};
}
//#endregion
//#region resources/js/lib/open-pdf.ts
/** Fetch a PDF that must be requested with a POST body (a selected id set). */
async function fetchPdfPost(url, ids) {
	return (await axios.post(url, { ids }, { responseType: "blob" })).data;
}
/** Open a PDF blob in a new tab so the user can view and print it. */
function openPdfBlob(blob) {
	const url = URL.createObjectURL(blob);
	window.open(url, "_blank", "noopener");
	setTimeout(() => URL.revokeObjectURL(url), 6e4);
}
//#endregion
export { BulkActionBar as a, ConfirmActionDialog as i, openPdfBlob as n, Checkbox as o, useRowSelection as r, fetchPdfPost as t };
