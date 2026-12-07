import { i as __toESM, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, o as usePage } from "./index.esm-DzyjH29e.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { i as CardTitle, n as CardContent, r as CardHeader, t as Card } from "./card-0U3SQ0m7.js";
//#region resources/js/Pages/Auth/ResetPassword.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ResetPasswordPage() {
	const { props } = usePage();
	const { token, email: initialEmail, errors } = props;
	const [email, setEmail] = (0, import_react.useState)(initialEmail || "");
	const [password, setPassword] = (0, import_react.useState)("");
	const [passwordConfirmation, setPasswordConfirmation] = (0, import_react.useState)("");
	const [saving, setSaving] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen flex items-center justify-center bg-gray-50 px-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			className: "w-full max-w-sm shadow-lg",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardHeader, {
				className: "pb-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardTitle, {
					className: "text-xl",
					children: "Choose a new password"
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardContent, {
				className: "pt-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: (event) => {
						event.preventDefault();
						setSaving(true);
						router3.post("/reset-password", {
							token,
							email,
							password,
							password_confirmation: passwordConfirmation
						}, { onFinish: () => setSaving(false) });
					},
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-sm font-medium",
							children: ["Email", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "email",
								value: email,
								onChange: (event) => setEmail(event.target.value),
								className: "mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30",
								autoComplete: "email"
							})]
						}),
						errors?.email && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-red-500",
							children: errors.email
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-sm font-medium",
							children: ["New password", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "password",
								value: password,
								onChange: (event) => setPassword(event.target.value),
								className: "mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30",
								autoComplete: "new-password"
							})]
						}),
						errors?.password && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-red-500",
							children: errors.password
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-sm font-medium",
							children: ["Confirm password", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "password",
								value: passwordConfirmation,
								onChange: (event) => setPasswordConfirmation(event.target.value),
								className: "mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-ring focus:ring-1 focus:ring-ring/30",
								autoComplete: "new-password"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							className: "h-10 w-full",
							disabled: saving,
							children: saving ? "Saving..." : "Reset password"
						})
					]
				})
			})]
		})
	});
}
ResetPasswordPage.layout = (page) => page;
//#endregion
export { ResetPasswordPage as default };
