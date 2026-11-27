import { i as router3 } from "./index.esm-C1Lufhkg.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as ShieldAlert } from "./shield-alert-DWM_zc33.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as Button } from "./button-B1JFs-bT.js";
import { n as CardContent, t as Card } from "./card-0U3SQ0m7.js";
import { SettingsLayout, SettingsSection } from "./SettingsComponents-BDTLZlVr.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Construction = createLucideIcon("construction", [
	["rect", {
		x: "2",
		y: "6",
		width: "20",
		height: "8",
		rx: "1",
		key: "1estib"
	}],
	["path", {
		d: "M17 14v7",
		key: "7m2elx"
	}],
	["path", {
		d: "M7 14v7",
		key: "1cm7wv"
	}],
	["path", {
		d: "M17 3v3",
		key: "1v4jwn"
	}],
	["path", {
		d: "M7 3v3",
		key: "7o6guu"
	}],
	["path", {
		d: "M10 14 2.3 6.3",
		key: "1023jk"
	}],
	["path", {
		d: "m14 6 7.7 7.7",
		key: "1s8pl2"
	}],
	["path", {
		d: "m8 6 8 8",
		key: "hl96qh"
	}]
]);
//#endregion
//#region resources/js/Pages/settings/UsersUnavailable.tsx
var import_jsx_runtime = require_jsx_runtime();
function UsersUnavailablePage() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SettingsLayout, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-3xl space-y-6 p-4 sm:p-6 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-indigo-500/5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "size-5 text-indigo-600" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-xl font-semibold tracking-tight",
					children: "User administration has moved"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-sm text-muted-foreground",
					children: "User administration is now organization-scoped. The old mock screen has been removed."
				})] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SettingsSection, {
				title: "Where to manage users",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardContent, {
					className: "space-y-4 p-5 text-sm text-muted-foreground",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Organization members, roles, membership status, and company access are managed under the Organization section of the sidebar." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "New users join through organization invitations. Invitation links are created from the Organization > Invitations screen." }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-2 sm:flex-row",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								className: "gap-2",
								onClick: () => router3.visit("/organization/members"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Construction, { className: "size-4" }), "Organization members"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								className: "gap-2",
								onClick: () => router3.visit("/organization/invitations"),
								children: "Invitations"
							})]
						})
					]
				}) })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex justify-end",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "outline",
					onClick: () => router3.visit("/settings"),
					children: "Back to Settings"
				})
			})
		]
	}) });
}
//#endregion
export { UsersUnavailablePage as default };
