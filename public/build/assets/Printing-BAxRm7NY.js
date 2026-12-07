import { i as __toESM, n as __commonJSMin, t as require_react } from "./react-DCO0ASPG.js";
import { i as router3, o as usePage } from "./index.esm-DzyjH29e.js";
import { t as createLucideIcon } from "./createLucideIcon--nD-f_FR.js";
import { t as ArrowLeft } from "./arrow-left-CE4TWQlw.js";
import { t as Check } from "./check-BFfFFZZu.js";
import { t as Eye } from "./eye-C9acyGZL.js";
import { t as FileText } from "./file-text-CkmQ0M6N.js";
import { t as LoaderCircle } from "./loader-circle-CdtlPMRw.js";
import { t as Printer } from "./printer-SCaoHvv-.js";
import { t as Trash2 } from "./trash-2-D6E37i_K.js";
import { t as TriangleAlert } from "./triangle-alert-D5zO2woV.js";
import { t as X } from "./x-BQUS0s1U.js";
import { i as ZoomIn, n as variantForDocument, r as ZoomOut, t as DocumentBody } from "./DocumentBody-CRJ5xOcK.js";
import { t as require_jsx_runtime } from "./jsx-runtime-BjJQA5sn.js";
import { t as cn } from "./utils-Bim8RyS4.js";
import { t as Button } from "./button-D8kES4Q5.js";
import { A as ChevronDown, C as Plus, D as Ellipsis, I as toast, N as Building2 } from "./app-FcS__GHb.js";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, r as DialogDescription, t as Dialog } from "./dialog-DcxXwhj1.js";
import { t as printItemsFor } from "./items-CJfUWRSG.js";
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Copy = createLucideIcon("copy", [["rect", {
	width: "14",
	height: "14",
	x: "8",
	y: "8",
	rx: "2",
	ry: "2",
	key: "17jyea"
}], ["path", {
	d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
	key: "zix9uf"
}]]);
/**
* @license lucide-react v1.26.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Star = createLucideIcon("star", [["path", {
	d: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",
	key: "r04s7s"
}]]);
//#endregion
//#region node_modules/normalize-wheel/src/UserAgent_DEPRECATED.js
var require_UserAgent_DEPRECATED = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Copyright 2004-present Facebook. All Rights Reserved.
	*
	* @providesModule UserAgent_DEPRECATED
	*/
	/**
	*  Provides entirely client-side User Agent and OS detection. You should prefer
	*  the non-deprecated UserAgent module when possible, which exposes our
	*  authoritative server-side PHP-based detection to the client.
	*
	*  Usage is straightforward:
	*
	*    if (UserAgent_DEPRECATED.ie()) {
	*      //  IE
	*    }
	*
	*  You can also do version checks:
	*
	*    if (UserAgent_DEPRECATED.ie() >= 7) {
	*      //  IE7 or better
	*    }
	*
	*  The browser functions will return NaN if the browser does not match, so
	*  you can also do version compares the other way:
	*
	*    if (UserAgent_DEPRECATED.ie() < 7) {
	*      //  IE6 or worse
	*    }
	*
	*  Note that the version is a float and may include a minor version number,
	*  so you should always use range operators to perform comparisons, not
	*  strict equality.
	*
	*  **Note:** You should **strongly** prefer capability detection to browser
	*  version detection where it's reasonable:
	*
	*    http://www.quirksmode.org/js/support.html
	*
	*  Further, we have a large number of mature wrapper functions and classes
	*  which abstract away many browser irregularities. Check the documentation,
	*  grep for things, or ask on javascript@lists.facebook.com before writing yet
	*  another copy of "event || window.event".
	*
	*/
	var _populated = false;
	var _ie;
	var _firefox;
	var _opera;
	var _webkit;
	var _chrome;
	var _ie_real_version;
	var _osx;
	var _windows;
	var _linux;
	var _android;
	var _win64;
	var _iphone;
	var _ipad;
	var _native;
	var _mobile;
	function _populate() {
		if (_populated) return;
		_populated = true;
		var uas = navigator.userAgent;
		var agent = /(?:MSIE.(\d+\.\d+))|(?:(?:Firefox|GranParadiso|Iceweasel).(\d+\.\d+))|(?:Opera(?:.+Version.|.)(\d+\.\d+))|(?:AppleWebKit.(\d+(?:\.\d+)?))|(?:Trident\/\d+\.\d+.*rv:(\d+\.\d+))/.exec(uas);
		var os = /(Mac OS X)|(Windows)|(Linux)/.exec(uas);
		_iphone = /\b(iPhone|iP[ao]d)/.exec(uas);
		_ipad = /\b(iP[ao]d)/.exec(uas);
		_android = /Android/i.exec(uas);
		_native = /FBAN\/\w+;/i.exec(uas);
		_mobile = /Mobile/i.exec(uas);
		_win64 = !!/Win64/.exec(uas);
		if (agent) {
			_ie = agent[1] ? parseFloat(agent[1]) : agent[5] ? parseFloat(agent[5]) : NaN;
			if (_ie && document && document.documentMode) _ie = document.documentMode;
			var trident = /(?:Trident\/(\d+.\d+))/.exec(uas);
			_ie_real_version = trident ? parseFloat(trident[1]) + 4 : _ie;
			_firefox = agent[2] ? parseFloat(agent[2]) : NaN;
			_opera = agent[3] ? parseFloat(agent[3]) : NaN;
			_webkit = agent[4] ? parseFloat(agent[4]) : NaN;
			if (_webkit) {
				agent = /(?:Chrome\/(\d+\.\d+))/.exec(uas);
				_chrome = agent && agent[1] ? parseFloat(agent[1]) : NaN;
			} else _chrome = NaN;
		} else _ie = _firefox = _opera = _chrome = _webkit = NaN;
		if (os) {
			if (os[1]) {
				var ver = /(?:Mac OS X (\d+(?:[._]\d+)?))/.exec(uas);
				_osx = ver ? parseFloat(ver[1].replace("_", ".")) : true;
			} else _osx = false;
			_windows = !!os[2];
			_linux = !!os[3];
		} else _osx = _windows = _linux = false;
	}
	var UserAgent_DEPRECATED = {
		/**
		*  Check if the UA is Internet Explorer.
		*
		*
		*  @return float|NaN Version number (if match) or NaN.
		*/
		ie: function() {
			return _populate() || _ie;
		},
		/**
		* Check if we're in Internet Explorer compatibility mode.
		*
		* @return bool true if in compatibility mode, false if
		* not compatibility mode or not ie
		*/
		ieCompatibilityMode: function() {
			return _populate() || _ie_real_version > _ie;
		},
		/**
		* Whether the browser is 64-bit IE.  Really, this is kind of weak sauce;  we
		* only need this because Skype can't handle 64-bit IE yet.  We need to remove
		* this when we don't need it -- tracked by #601957.
		*/
		ie64: function() {
			return UserAgent_DEPRECATED.ie() && _win64;
		},
		/**
		*  Check if the UA is Firefox.
		*
		*
		*  @return float|NaN Version number (if match) or NaN.
		*/
		firefox: function() {
			return _populate() || _firefox;
		},
		/**
		*  Check if the UA is Opera.
		*
		*
		*  @return float|NaN Version number (if match) or NaN.
		*/
		opera: function() {
			return _populate() || _opera;
		},
		/**
		*  Check if the UA is WebKit.
		*
		*
		*  @return float|NaN Version number (if match) or NaN.
		*/
		webkit: function() {
			return _populate() || _webkit;
		},
		/**
		*  For Push
		*  WILL BE REMOVED VERY SOON. Use UserAgent_DEPRECATED.webkit
		*/
		safari: function() {
			return UserAgent_DEPRECATED.webkit();
		},
		/**
		*  Check if the UA is a Chrome browser.
		*
		*
		*  @return float|NaN Version number (if match) or NaN.
		*/
		chrome: function() {
			return _populate() || _chrome;
		},
		/**
		*  Check if the user is running Windows.
		*
		*  @return bool `true' if the user's OS is Windows.
		*/
		windows: function() {
			return _populate() || _windows;
		},
		/**
		*  Check if the user is running Mac OS X.
		*
		*  @return float|bool   Returns a float if a version number is detected,
		*                       otherwise true/false.
		*/
		osx: function() {
			return _populate() || _osx;
		},
		/**
		* Check if the user is running Linux.
		*
		* @return bool `true' if the user's OS is some flavor of Linux.
		*/
		linux: function() {
			return _populate() || _linux;
		},
		/**
		* Check if the user is running on an iPhone or iPod platform.
		*
		* @return bool `true' if the user is running some flavor of the
		*    iPhone OS.
		*/
		iphone: function() {
			return _populate() || _iphone;
		},
		mobile: function() {
			return _populate() || _iphone || _ipad || _android || _mobile;
		},
		nativeApp: function() {
			return _populate() || _native;
		},
		android: function() {
			return _populate() || _android;
		},
		ipad: function() {
			return _populate() || _ipad;
		}
	};
	module.exports = UserAgent_DEPRECATED;
}));
//#endregion
//#region node_modules/normalize-wheel/src/ExecutionEnvironment.js
/**
* Copyright (c) 2015, Facebook, Inc.
* All rights reserved.
*
* This source code is licensed under the BSD-style license found in the
* LICENSE file in the root directory of this source tree. An additional grant
* of patent rights can be found in the PATENTS file in the same directory.
*
* @providesModule ExecutionEnvironment
*/
var require_ExecutionEnvironment = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var canUseDOM = !!(typeof window !== "undefined" && window.document && window.document.createElement);
	module.exports = {
		canUseDOM,
		canUseWorkers: typeof Worker !== "undefined",
		canUseEventListeners: canUseDOM && !!(window.addEventListener || window.attachEvent),
		canUseViewport: canUseDOM && !!window.screen,
		isInWorker: !canUseDOM
	};
}));
//#endregion
//#region node_modules/normalize-wheel/src/isEventSupported.js
/**
* Copyright 2013-2015, Facebook, Inc.
* All rights reserved.
*
* This source code is licensed under the BSD-style license found in the
* LICENSE file in the root directory of this source tree. An additional grant
* of patent rights can be found in the PATENTS file in the same directory.
*
* @providesModule isEventSupported
*/
var require_isEventSupported = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var ExecutionEnvironment = require_ExecutionEnvironment();
	var useHasFeature;
	if (ExecutionEnvironment.canUseDOM) useHasFeature = document.implementation && document.implementation.hasFeature && document.implementation.hasFeature("", "") !== true;
	/**
	* Checks if an event is supported in the current execution environment.
	*
	* NOTE: This will not work correctly for non-generic events such as `change`,
	* `reset`, `load`, `error`, and `select`.
	*
	* Borrows from Modernizr.
	*
	* @param {string} eventNameSuffix Event name, e.g. "click".
	* @param {?boolean} capture Check if the capture phase is supported.
	* @return {boolean} True if the event is supported.
	* @internal
	* @license Modernizr 3.0.0pre (Custom Build) | MIT
	*/
	function isEventSupported(eventNameSuffix, capture) {
		if (!ExecutionEnvironment.canUseDOM || capture && !("addEventListener" in document)) return false;
		var eventName = "on" + eventNameSuffix;
		var isSupported = eventName in document;
		if (!isSupported) {
			var element = document.createElement("div");
			element.setAttribute(eventName, "return;");
			isSupported = typeof element[eventName] === "function";
		}
		if (!isSupported && useHasFeature && eventNameSuffix === "wheel") isSupported = document.implementation.hasFeature("Events.wheel", "3.0");
		return isSupported;
	}
	module.exports = isEventSupported;
}));
//#endregion
//#region node_modules/normalize-wheel/src/normalizeWheel.js
/**
* Copyright (c) 2015, Facebook, Inc.
* All rights reserved.
*
* This source code is licensed under the BSD-style license found in the
* LICENSE file in the root directory of this source tree. An additional grant
* of patent rights can be found in the PATENTS file in the same directory.
*
* @providesModule normalizeWheel
* @typechecks
*/
var require_normalizeWheel = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var UserAgent_DEPRECATED = require_UserAgent_DEPRECATED();
	var isEventSupported = require_isEventSupported();
	var PIXEL_STEP = 10;
	var LINE_HEIGHT = 40;
	var PAGE_HEIGHT = 800;
	/**
	* Mouse wheel (and 2-finger trackpad) support on the web sucks.  It is
	* complicated, thus this doc is long and (hopefully) detailed enough to answer
	* your questions.
	*
	* If you need to react to the mouse wheel in a predictable way, this code is
	* like your bestest friend. * hugs *
	*
	* As of today, there are 4 DOM event types you can listen to:
	*
	*   'wheel'                -- Chrome(31+), FF(17+), IE(9+)
	*   'mousewheel'           -- Chrome, IE(6+), Opera, Safari
	*   'MozMousePixelScroll'  -- FF(3.5 only!) (2010-2013) -- don't bother!
	*   'DOMMouseScroll'       -- FF(0.9.7+) since 2003
	*
	* So what to do?  The is the best:
	*
	*   normalizeWheel.getEventType();
	*
	* In your event callback, use this code to get sane interpretation of the
	* deltas.  This code will return an object with properties:
	*
	*   spinX   -- normalized spin speed (use for zoom) - x plane
	*   spinY   -- " - y plane
	*   pixelX  -- normalized distance (to pixels) - x plane
	*   pixelY  -- " - y plane
	*
	* Wheel values are provided by the browser assuming you are using the wheel to
	* scroll a web page by a number of lines or pixels (or pages).  Values can vary
	* significantly on different platforms and browsers, forgetting that you can
	* scroll at different speeds.  Some devices (like trackpads) emit more events
	* at smaller increments with fine granularity, and some emit massive jumps with
	* linear speed or acceleration.
	*
	* This code does its best to normalize the deltas for you:
	*
	*   - spin is trying to normalize how far the wheel was spun (or trackpad
	*     dragged).  This is super useful for zoom support where you want to
	*     throw away the chunky scroll steps on the PC and make those equal to
	*     the slow and smooth tiny steps on the Mac. Key data: This code tries to
	*     resolve a single slow step on a wheel to 1.
	*
	*   - pixel is normalizing the desired scroll delta in pixel units.  You'll
	*     get the crazy differences between browsers, but at least it'll be in
	*     pixels!
	*
	*   - positive value indicates scrolling DOWN/RIGHT, negative UP/LEFT.  This
	*     should translate to positive value zooming IN, negative zooming OUT.
	*     This matches the newer 'wheel' event.
	*
	* Why are there spinX, spinY (or pixels)?
	*
	*   - spinX is a 2-finger side drag on the trackpad, and a shift + wheel turn
	*     with a mouse.  It results in side-scrolling in the browser by default.
	*
	*   - spinY is what you expect -- it's the classic axis of a mouse wheel.
	*
	*   - I dropped spinZ/pixelZ.  It is supported by the DOM 3 'wheel' event and
	*     probably is by browsers in conjunction with fancy 3D controllers .. but
	*     you know.
	*
	* Implementation info:
	*
	* Examples of 'wheel' event if you scroll slowly (down) by one step with an
	* average mouse:
	*
	*   OS X + Chrome  (mouse)     -    4   pixel delta  (wheelDelta -120)
	*   OS X + Safari  (mouse)     -  N/A   pixel delta  (wheelDelta  -12)
	*   OS X + Firefox (mouse)     -    0.1 line  delta  (wheelDelta  N/A)
	*   Win8 + Chrome  (mouse)     -  100   pixel delta  (wheelDelta -120)
	*   Win8 + Firefox (mouse)     -    3   line  delta  (wheelDelta -120)
	*
	* On the trackpad:
	*
	*   OS X + Chrome  (trackpad)  -    2   pixel delta  (wheelDelta   -6)
	*   OS X + Firefox (trackpad)  -    1   pixel delta  (wheelDelta  N/A)
	*
	* On other/older browsers.. it's more complicated as there can be multiple and
	* also missing delta values.
	*
	* The 'wheel' event is more standard:
	*
	* http://www.w3.org/TR/DOM-Level-3-Events/#events-wheelevents
	*
	* The basics is that it includes a unit, deltaMode (pixels, lines, pages), and
	* deltaX, deltaY and deltaZ.  Some browsers provide other values to maintain
	* backward compatibility with older events.  Those other values help us
	* better normalize spin speed.  Example of what the browsers provide:
	*
	*                          | event.wheelDelta | event.detail
	*        ------------------+------------------+--------------
	*          Safari v5/OS X  |       -120       |       0
	*          Safari v5/Win7  |       -120       |       0
	*         Chrome v17/OS X  |       -120       |       0
	*         Chrome v17/Win7  |       -120       |       0
	*                IE9/Win7  |       -120       |   undefined
	*         Firefox v4/OS X  |     undefined    |       1
	*         Firefox v4/Win7  |     undefined    |       3
	*
	*/
	function normalizeWheel(event) {
		var sX = 0, sY = 0, pX = 0, pY = 0;
		if ("detail" in event) sY = event.detail;
		if ("wheelDelta" in event) sY = -event.wheelDelta / 120;
		if ("wheelDeltaY" in event) sY = -event.wheelDeltaY / 120;
		if ("wheelDeltaX" in event) sX = -event.wheelDeltaX / 120;
		if ("axis" in event && event.axis === event.HORIZONTAL_AXIS) {
			sX = sY;
			sY = 0;
		}
		pX = sX * PIXEL_STEP;
		pY = sY * PIXEL_STEP;
		if ("deltaY" in event) pY = event.deltaY;
		if ("deltaX" in event) pX = event.deltaX;
		if ((pX || pY) && event.deltaMode) if (event.deltaMode == 1) {
			pX *= LINE_HEIGHT;
			pY *= LINE_HEIGHT;
		} else {
			pX *= PAGE_HEIGHT;
			pY *= PAGE_HEIGHT;
		}
		if (pX && !sX) sX = pX < 1 ? -1 : 1;
		if (pY && !sY) sY = pY < 1 ? -1 : 1;
		return {
			spinX: sX,
			spinY: sY,
			pixelX: pX,
			pixelY: pY
		};
	}
	/**
	* The best combination if you prefer spinX + spinY normalization.  It favors
	* the older DOMMouseScroll for Firefox, as FF does not include wheelDelta with
	* 'wheel' event, making spin speed determination impossible.
	*/
	normalizeWheel.getEventType = function() {
		return UserAgent_DEPRECATED.firefox() ? "DOMMouseScroll" : isEventSupported("wheel") ? "wheel" : "mousewheel";
	};
	module.exports = normalizeWheel;
}));
//#endregion
//#region node_modules/normalize-wheel/index.js
var require_normalize_wheel = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require_normalizeWheel();
}));
//#endregion
//#region node_modules/react-easy-crop/index.module.mjs
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_normalize_wheel = /* @__PURE__ */ __toESM(require_normalize_wheel(), 1);
function _typeof(o) {
	"@babel/helpers - typeof";
	return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o) {
		return typeof o;
	} : function(o) {
		return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
	}, _typeof(o);
}
function toPrimitive(t, r) {
	if ("object" != _typeof(t) || !t) return t;
	var e = t[Symbol.toPrimitive];
	if (void 0 !== e) {
		var i = e.call(t, r || "default");
		if ("object" != _typeof(i)) return i;
		throw new TypeError("@@toPrimitive must return a primitive value.");
	}
	return ("string" === r ? String : Number)(t);
}
function toPropertyKey(t) {
	var i = toPrimitive(t, "string");
	return "symbol" == _typeof(i) ? i : i + "";
}
function _defineProperty(e, r, t) {
	return (r = toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
		value: t,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[r] = t, e;
}
function ownKeys(e, r) {
	var t = Object.keys(e);
	if (Object.getOwnPropertySymbols) {
		var o = Object.getOwnPropertySymbols(e);
		r && (o = o.filter(function(r) {
			return Object.getOwnPropertyDescriptor(e, r).enumerable;
		})), t.push.apply(t, o);
	}
	return t;
}
function _objectSpread2(e) {
	for (var r = 1; r < arguments.length; r++) {
		var t = null != arguments[r] ? arguments[r] : {};
		r % 2 ? ownKeys(Object(t), !0).forEach(function(r) {
			_defineProperty(e, r, t[r]);
		}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function(r) {
			Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
		});
	}
	return e;
}
/**
* Compute the dimension of the crop area based on media size,
* aspect ratio and optionally rotation
*/
function getCropSize(mediaWidth, mediaHeight, containerWidth, containerHeight, aspect, rotation = 0) {
	const { width, height } = rotateSize(mediaWidth, mediaHeight, rotation);
	const fittingWidth = Math.min(width, containerWidth);
	const fittingHeight = Math.min(height, containerHeight);
	if (fittingWidth > fittingHeight * aspect) return {
		width: fittingHeight * aspect,
		height: fittingHeight
	};
	return {
		width: fittingWidth,
		height: fittingWidth / aspect
	};
}
/**
* Compute media zoom.
* We fit the media into the container with "max-width: 100%; max-height: 100%;"
*/
function getMediaZoom(mediaSize) {
	return mediaSize.width > mediaSize.height ? mediaSize.width / mediaSize.naturalWidth : mediaSize.height / mediaSize.naturalHeight;
}
/**
* Ensure a new media position stays in the crop area.
*/
function restrictPosition(position, mediaSize, cropSize, zoom, rotation = 0) {
	const { width, height } = rotateSize(mediaSize.width, mediaSize.height, rotation);
	return {
		x: restrictPositionCoord(position.x, width, cropSize.width, zoom),
		y: restrictPositionCoord(position.y, height, cropSize.height, zoom)
	};
}
function restrictPositionCoord(position, mediaSize, cropSize, zoom) {
	const maxPosition = Math.abs(mediaSize * zoom / 2 - cropSize / 2);
	return clamp(position, -maxPosition, maxPosition);
}
function getDistanceBetweenPoints(pointA, pointB) {
	return Math.sqrt(Math.pow(pointA.y - pointB.y, 2) + Math.pow(pointA.x - pointB.x, 2));
}
function getRotationBetweenPoints(pointA, pointB) {
	return Math.atan2(pointB.y - pointA.y, pointB.x - pointA.x) * 180 / Math.PI;
}
/**
* Compute the output cropped area of the media in percentages and pixels.
* x/y are the top-left coordinates on the src media
*/
function computeCroppedArea(crop, mediaSize, cropSize, aspect, zoom, rotation = 0, restrictPosition = true) {
	const limitAreaFn = restrictPosition ? limitArea : noOp;
	const mediaBBoxSize = rotateSize(mediaSize.width, mediaSize.height, rotation);
	const mediaNaturalBBoxSize = rotateSize(mediaSize.naturalWidth, mediaSize.naturalHeight, rotation);
	const croppedAreaPercentages = {
		x: limitAreaFn(100, ((mediaBBoxSize.width - cropSize.width / zoom) / 2 - crop.x / zoom) / mediaBBoxSize.width * 100),
		y: limitAreaFn(100, ((mediaBBoxSize.height - cropSize.height / zoom) / 2 - crop.y / zoom) / mediaBBoxSize.height * 100),
		width: limitAreaFn(100, cropSize.width / mediaBBoxSize.width * 100 / zoom),
		height: limitAreaFn(100, cropSize.height / mediaBBoxSize.height * 100 / zoom)
	};
	const widthInPixels = Math.round(limitAreaFn(mediaNaturalBBoxSize.width, croppedAreaPercentages.width * mediaNaturalBBoxSize.width / 100));
	const heightInPixels = Math.round(limitAreaFn(mediaNaturalBBoxSize.height, croppedAreaPercentages.height * mediaNaturalBBoxSize.height / 100));
	const sizePixels = mediaNaturalBBoxSize.width >= mediaNaturalBBoxSize.height * aspect ? {
		width: Math.round(heightInPixels * aspect),
		height: heightInPixels
	} : {
		width: widthInPixels,
		height: Math.round(widthInPixels / aspect)
	};
	return {
		croppedAreaPercentages,
		croppedAreaPixels: _objectSpread2(_objectSpread2({}, sizePixels), {}, {
			x: Math.round(limitAreaFn(mediaNaturalBBoxSize.width - sizePixels.width, croppedAreaPercentages.x * mediaNaturalBBoxSize.width / 100)),
			y: Math.round(limitAreaFn(mediaNaturalBBoxSize.height - sizePixels.height, croppedAreaPercentages.y * mediaNaturalBBoxSize.height / 100))
		})
	};
}
/**
* Ensure the returned value is between 0 and max
*/
function limitArea(max, value) {
	return Math.min(max, Math.max(0, value));
}
function noOp(_max, value) {
	return value;
}
/**
* Compute crop and zoom from the croppedAreaPercentages.
*/
function getInitialCropFromCroppedAreaPercentages(croppedAreaPercentages, mediaSize, rotation, cropSize, minZoom, maxZoom) {
	const mediaBBoxSize = rotateSize(mediaSize.width, mediaSize.height, rotation);
	const zoom = clamp(cropSize.width / mediaBBoxSize.width * (100 / croppedAreaPercentages.width), minZoom, maxZoom);
	return {
		crop: {
			x: zoom * mediaBBoxSize.width / 2 - cropSize.width / 2 - mediaBBoxSize.width * zoom * (croppedAreaPercentages.x / 100),
			y: zoom * mediaBBoxSize.height / 2 - cropSize.height / 2 - mediaBBoxSize.height * zoom * (croppedAreaPercentages.y / 100)
		},
		zoom
	};
}
/**
* Compute zoom from the croppedAreaPixels
*/
function getZoomFromCroppedAreaPixels(croppedAreaPixels, mediaSize, cropSize) {
	const mediaZoom = getMediaZoom(mediaSize);
	return cropSize.height > cropSize.width ? cropSize.height / (croppedAreaPixels.height * mediaZoom) : cropSize.width / (croppedAreaPixels.width * mediaZoom);
}
/**
* Compute crop and zoom from the croppedAreaPixels
*/
function getInitialCropFromCroppedAreaPixels(croppedAreaPixels, mediaSize, rotation = 0, cropSize, minZoom, maxZoom) {
	const mediaNaturalBBoxSize = rotateSize(mediaSize.naturalWidth, mediaSize.naturalHeight, rotation);
	const zoom = clamp(getZoomFromCroppedAreaPixels(croppedAreaPixels, mediaSize, cropSize), minZoom, maxZoom);
	const cropZoom = cropSize.height > cropSize.width ? cropSize.height / croppedAreaPixels.height : cropSize.width / croppedAreaPixels.width;
	return {
		crop: {
			x: ((mediaNaturalBBoxSize.width - croppedAreaPixels.width) / 2 - croppedAreaPixels.x) * cropZoom,
			y: ((mediaNaturalBBoxSize.height - croppedAreaPixels.height) / 2 - croppedAreaPixels.y) * cropZoom
		},
		zoom
	};
}
/**
* Return the point that is the center of point a and b
*/
function getCenter(a, b) {
	return {
		x: (b.x + a.x) / 2,
		y: (b.y + a.y) / 2
	};
}
function getRadianAngle(degreeValue) {
	return degreeValue * Math.PI / 180;
}
/**
* Returns the new bounding area of a rotated rectangle.
*/
function rotateSize(width, height, rotation) {
	const rotRad = getRadianAngle(rotation);
	return {
		width: Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
		height: Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height)
	};
}
/**
* Clamp value between min and max
*/
function clamp(value, min, max) {
	return Math.min(Math.max(value, min), max);
}
/**
* Combine multiple class names into a single string.
*/
function classNames(...args) {
	return args.filter((value) => {
		if (typeof value === "string" && value.length > 0) return true;
		return false;
	}).join(" ").trim();
}
var styles_default = ".reactEasyCrop_Container {\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  overflow: hidden;\n  user-select: none;\n  touch-action: none;\n  cursor: move;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n}\n\n.reactEasyCrop_Image,\n.reactEasyCrop_Video {\n  will-change: transform; /* this improves performances and prevent painting issues on iOS Chrome */\n  max-width: unset; /* prevent global img/video reset rules from constraining the cropper media */\n}\n\n.reactEasyCrop_Contain {\n  max-width: 100%;\n  max-height: 100%;\n  margin: auto;\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  left: 0;\n  right: 0;\n}\n.reactEasyCrop_Cover_Horizontal {\n  width: 100%;\n  height: auto;\n}\n.reactEasyCrop_Cover_Vertical {\n  width: auto;\n  height: 100%;\n}\n\n.reactEasyCrop_CropArea {\n  position: absolute;\n  left: 50%;\n  top: 50%;\n  transform: translate(-50%, -50%);\n  border: 1px solid rgba(255, 255, 255, 0.5);\n  box-sizing: border-box;\n  box-shadow: 0 0 0 9999em;\n  color: rgba(0, 0, 0, 0.5);\n  overflow: hidden;\n}\n\n.reactEasyCrop_CropAreaRound {\n  border-radius: 50%;\n}\n\n.reactEasyCrop_CropAreaGrid::before {\n  content: ' ';\n  box-sizing: border-box;\n  position: absolute;\n  border: 1px solid rgba(255, 255, 255, 0.5);\n  top: 0;\n  bottom: 0;\n  left: 33.33%;\n  right: 33.33%;\n  border-top: 0;\n  border-bottom: 0;\n}\n\n.reactEasyCrop_CropAreaGrid::after {\n  content: ' ';\n  box-sizing: border-box;\n  position: absolute;\n  border: 1px solid rgba(255, 255, 255, 0.5);\n  top: 33.33%;\n  bottom: 33.33%;\n  left: 0;\n  right: 0;\n  border-left: 0;\n  border-right: 0;\n}\n";
var RESIZE_EMIT_DEBOUNCE_TIME = 250;
var MIN_ZOOM = 1;
var MAX_ZOOM = 3;
var KEYBOARD_STEP = 1;
var Cropper = class Cropper extends import_react.Component {
	constructor(..._args) {
		super(..._args);
		this.cropperRef = import_react.createRef();
		this.imageRef = import_react.createRef();
		this.videoRef = import_react.createRef();
		this.containerPosition = {
			x: 0,
			y: 0
		};
		this.containerRef = null;
		this.styleRef = null;
		this.containerRect = null;
		this.mediaSize = {
			width: 0,
			height: 0,
			naturalWidth: 0,
			naturalHeight: 0
		};
		this.dragStartPosition = {
			x: 0,
			y: 0
		};
		this.dragStartCrop = {
			x: 0,
			y: 0
		};
		this.gestureZoomStart = 0;
		this.gestureRotationStart = 0;
		this.isTouching = false;
		this.lastPinchDistance = 0;
		this.lastPinchRotation = 0;
		this.rafDragTimeout = null;
		this.rafPinchTimeout = null;
		this.wheelTimer = null;
		this.resizeEmitTimer = null;
		this.currentDoc = typeof document !== "undefined" ? document : null;
		this.currentWindow = typeof window !== "undefined" ? window : null;
		this.resizeObserver = null;
		this.previousCropSize = null;
		this.isInitialized = false;
		this.dragInteractionSource = null;
		this.state = {
			cropSize: null,
			hasWheelJustStarted: false,
			mediaObjectFit: void 0
		};
		this.initResizeObserver = () => {
			if (typeof window.ResizeObserver === "undefined" || !this.containerRef) return;
			let isFirstResize = true;
			this.resizeObserver = new window.ResizeObserver((entries) => {
				if (isFirstResize) {
					isFirstResize = false;
					return;
				}
				this.computeSizes({ isResizeTriggered: true });
			});
			this.resizeObserver.observe(this.containerRef);
		};
		this.onWindowResize = () => {
			this.computeSizes({ isResizeTriggered: true });
		};
		this.preventZoomSafari = (e) => e.preventDefault();
		this.cleanEvents = () => {
			if (!this.currentDoc) return;
			this.currentDoc.removeEventListener("mousemove", this.onMouseMove);
			this.currentDoc.removeEventListener("mouseup", this.onDragStopped);
			this.currentDoc.removeEventListener("touchmove", this.onTouchMove);
			this.currentDoc.removeEventListener("touchend", this.onDragStopped);
			this.currentDoc.removeEventListener("gesturechange", this.onGestureChange);
			this.currentDoc.removeEventListener("gestureend", this.onGestureEnd);
			this.currentDoc.removeEventListener("scroll", this.onScroll);
		};
		this.clearScrollEvent = () => {
			if (this.containerRef) this.containerRef.removeEventListener("wheel", this.onWheel);
			if (this.wheelTimer) clearTimeout(this.wheelTimer);
		};
		this.onMediaLoad = () => {
			const cropSize = this.computeSizes();
			if (cropSize) {
				this.previousCropSize = cropSize;
				this.emitCropData();
				this.setInitialCrop(cropSize);
				this.isInitialized = true;
			}
			if (this.props.onMediaLoaded) this.props.onMediaLoaded(this.mediaSize);
		};
		this.setInitialCrop = (cropSize) => {
			if (this.props.initialCroppedAreaPercentages) {
				const { crop, zoom } = getInitialCropFromCroppedAreaPercentages(this.props.initialCroppedAreaPercentages, this.mediaSize, this.props.rotation, cropSize, this.props.minZoom, this.props.maxZoom);
				this.props.onCropChange(crop);
				this.props.onZoomChange && this.props.onZoomChange(zoom);
			} else if (this.props.initialCroppedAreaPixels) {
				const { crop, zoom } = getInitialCropFromCroppedAreaPixels(this.props.initialCroppedAreaPixels, this.mediaSize, this.props.rotation, cropSize, this.props.minZoom, this.props.maxZoom);
				this.props.onCropChange(crop);
				this.props.onZoomChange && this.props.onZoomChange(zoom);
			}
		};
		this.computeSizes = ({ isResizeTriggered = false } = {}) => {
			const mediaRef = this.imageRef.current || this.videoRef.current;
			if (mediaRef && this.containerRef) {
				var _this$imageRef$curren, _this$videoRef$curren, _this$imageRef$curren2, _this$videoRef$curren2, _this$state$cropSize, _this$state$cropSize2;
				this.containerRect = this.containerRef.getBoundingClientRect();
				this.saveContainerPosition();
				const containerAspect = this.containerRect.width / this.containerRect.height;
				const naturalWidth = ((_this$imageRef$curren = this.imageRef.current) === null || _this$imageRef$curren === void 0 ? void 0 : _this$imageRef$curren.naturalWidth) || ((_this$videoRef$curren = this.videoRef.current) === null || _this$videoRef$curren === void 0 ? void 0 : _this$videoRef$curren.videoWidth) || 0;
				const naturalHeight = ((_this$imageRef$curren2 = this.imageRef.current) === null || _this$imageRef$curren2 === void 0 ? void 0 : _this$imageRef$curren2.naturalHeight) || ((_this$videoRef$curren2 = this.videoRef.current) === null || _this$videoRef$curren2 === void 0 ? void 0 : _this$videoRef$curren2.videoHeight) || 0;
				const isMediaScaledDown = mediaRef.offsetWidth < naturalWidth || mediaRef.offsetHeight < naturalHeight;
				const mediaAspect = naturalWidth / naturalHeight;
				let renderedMediaSize;
				if (isMediaScaledDown) {
					var _this$state$mediaObje;
					switch ((_this$state$mediaObje = this.state.mediaObjectFit) !== null && _this$state$mediaObje !== void 0 ? _this$state$mediaObje : this.getObjectFit()) {
						default:
						case "contain":
							renderedMediaSize = containerAspect > mediaAspect ? {
								width: this.containerRect.height * mediaAspect,
								height: this.containerRect.height
							} : {
								width: this.containerRect.width,
								height: this.containerRect.width / mediaAspect
							};
							break;
						case "horizontal-cover":
							renderedMediaSize = {
								width: this.containerRect.width,
								height: this.containerRect.width / mediaAspect
							};
							break;
						case "vertical-cover":
							renderedMediaSize = {
								width: this.containerRect.height * mediaAspect,
								height: this.containerRect.height
							};
							break;
					}
				} else renderedMediaSize = {
					width: mediaRef.offsetWidth,
					height: mediaRef.offsetHeight
				};
				this.mediaSize = _objectSpread2(_objectSpread2({}, renderedMediaSize), {}, {
					naturalWidth,
					naturalHeight
				});
				if (this.props.setMediaSize) this.props.setMediaSize(this.mediaSize);
				const cropSize = this.props.cropSize ? this.props.cropSize : getCropSize(this.mediaSize.width, this.mediaSize.height, this.containerRect.width, this.containerRect.height, this.props.aspect, this.props.rotation);
				if (((_this$state$cropSize = this.state.cropSize) === null || _this$state$cropSize === void 0 ? void 0 : _this$state$cropSize.height) !== cropSize.height || ((_this$state$cropSize2 = this.state.cropSize) === null || _this$state$cropSize2 === void 0 ? void 0 : _this$state$cropSize2.width) !== cropSize.width) this.props.onCropSizeChange && this.props.onCropSizeChange(cropSize);
				this.setState({ cropSize }, () => this.recomputeCropPosition({ isResizeTriggered }));
				if (this.props.setCropSize) this.props.setCropSize(cropSize);
				return cropSize;
			}
		};
		this.saveContainerPosition = () => {
			if (this.containerRef) {
				const bounds = this.containerRef.getBoundingClientRect();
				this.containerPosition = {
					x: bounds.left,
					y: bounds.top
				};
			}
		};
		this.onMouseDown = (e) => {
			if (!this.currentDoc) return;
			e.preventDefault();
			this.currentDoc.addEventListener("mousemove", this.onMouseMove);
			this.currentDoc.addEventListener("mouseup", this.onDragStopped);
			this.saveContainerPosition();
			this.onDragStart(Cropper.getMousePoint(e), "mouse");
		};
		this.onMouseMove = (e) => this.onDrag(Cropper.getMousePoint(e));
		this.onScroll = (e) => {
			if (!this.currentDoc) return;
			e.preventDefault();
			this.saveContainerPosition();
		};
		this.onTouchStart = (e) => {
			if (!this.currentDoc) return;
			this.isTouching = true;
			if (this.props.onTouchRequest && !this.props.onTouchRequest(e)) return;
			this.currentDoc.addEventListener("touchmove", this.onTouchMove, { passive: false });
			this.currentDoc.addEventListener("touchend", this.onDragStopped);
			this.saveContainerPosition();
			if (e.touches.length === 2) this.onPinchStart(e);
			else if (e.touches.length === 1) this.onDragStart(Cropper.getTouchPoint(e.touches[0]), "touch");
		};
		this.onTouchMove = (e) => {
			e.preventDefault();
			if (e.touches.length === 2) this.onPinchMove(e);
			else if (e.touches.length === 1) this.onDrag(Cropper.getTouchPoint(e.touches[0]));
		};
		this.onGestureStart = (e) => {
			if (!this.currentDoc) return;
			e.preventDefault();
			this.currentDoc.addEventListener("gesturechange", this.onGestureChange);
			this.currentDoc.addEventListener("gestureend", this.onGestureEnd);
			this.gestureZoomStart = this.props.zoom;
			this.gestureRotationStart = this.props.rotation;
		};
		this.onGestureChange = (e) => {
			e.preventDefault();
			if (this.isTouching) return;
			const point = Cropper.getMousePoint(e);
			const newZoom = this.gestureZoomStart - 1 + e.scale;
			this.setNewZoom(newZoom, point, { shouldUpdatePosition: true });
			if (this.props.onRotationChange) {
				const newRotation = this.gestureRotationStart + e.rotation;
				this.props.onRotationChange(newRotation);
			}
		};
		this.onGestureEnd = (e) => {
			this.cleanEvents();
		};
		this.onDragStart = ({ x, y }, source) => {
			var _this$props$onInterac, _this$props;
			this.dragStartPosition = {
				x,
				y
			};
			this.dragStartCrop = _objectSpread2({}, this.props.crop);
			this.dragInteractionSource = source;
			(_this$props$onInterac = (_this$props = this.props).onInteractionStart) === null || _this$props$onInterac === void 0 || _this$props$onInterac.call(_this$props, { source });
		};
		this.onDrag = ({ x, y }) => {
			if (!this.currentWindow) return;
			if (this.rafDragTimeout) this.currentWindow.cancelAnimationFrame(this.rafDragTimeout);
			this.rafDragTimeout = this.currentWindow.requestAnimationFrame(() => {
				if (!this.state.cropSize) return;
				if (x === void 0 || y === void 0) return;
				const offsetX = x - this.dragStartPosition.x;
				const offsetY = y - this.dragStartPosition.y;
				const requestedPosition = {
					x: this.dragStartCrop.x + offsetX,
					y: this.dragStartCrop.y + offsetY
				};
				const newPosition = this.props.restrictPosition ? restrictPosition(requestedPosition, this.mediaSize, this.state.cropSize, this.props.zoom, this.props.rotation) : requestedPosition;
				this.props.onCropChange(newPosition);
			});
		};
		this.onDragStopped = () => {
			var _this$props$onInterac2, _this$props2, _this$dragInteraction;
			this.isTouching = false;
			this.cleanEvents();
			this.emitCropData();
			(_this$props$onInterac2 = (_this$props2 = this.props).onInteractionEnd) === null || _this$props$onInterac2 === void 0 || _this$props$onInterac2.call(_this$props2, { source: (_this$dragInteraction = this.dragInteractionSource) !== null && _this$dragInteraction !== void 0 ? _this$dragInteraction : "mouse" });
			this.dragInteractionSource = null;
		};
		this.onWheel = (e) => {
			if (!this.currentWindow) return;
			if (this.props.onWheelRequest && !this.props.onWheelRequest(e)) return;
			e.preventDefault();
			const point = Cropper.getMousePoint(e);
			const { pixelY } = (0, import_normalize_wheel.default)(e);
			const newZoom = this.props.zoom - pixelY * this.props.zoomSpeed / 200;
			this.setNewZoom(newZoom, point, { shouldUpdatePosition: true });
			if (!this.state.hasWheelJustStarted) this.setState({ hasWheelJustStarted: true }, () => {
				var _this$props$onInterac3, _this$props3;
				return (_this$props$onInterac3 = (_this$props3 = this.props).onInteractionStart) === null || _this$props$onInterac3 === void 0 ? void 0 : _this$props$onInterac3.call(_this$props3, { source: "wheel" });
			});
			if (this.wheelTimer) clearTimeout(this.wheelTimer);
			this.wheelTimer = this.currentWindow.setTimeout(() => this.setState({ hasWheelJustStarted: false }, () => {
				var _this$props$onInterac4, _this$props4;
				return (_this$props$onInterac4 = (_this$props4 = this.props).onInteractionEnd) === null || _this$props$onInterac4 === void 0 ? void 0 : _this$props$onInterac4.call(_this$props4, { source: "wheel" });
			}), 250);
		};
		this.getPointOnContainer = ({ x, y }, containerTopLeft) => {
			if (!this.containerRect) throw new Error("The Cropper is not mounted");
			return {
				x: this.containerRect.width / 2 - (x - containerTopLeft.x),
				y: this.containerRect.height / 2 - (y - containerTopLeft.y)
			};
		};
		this.getPointOnMedia = ({ x, y }) => {
			const { crop, zoom } = this.props;
			return {
				x: (x + crop.x) / zoom,
				y: (y + crop.y) / zoom
			};
		};
		this.setNewZoom = (zoom, point, { shouldUpdatePosition = true } = {}) => {
			if (!this.state.cropSize || !this.props.onZoomChange) return;
			const newZoom = clamp(zoom, this.props.minZoom, this.props.maxZoom);
			if (shouldUpdatePosition) {
				const zoomPoint = this.getPointOnContainer(point, this.containerPosition);
				const zoomTarget = this.getPointOnMedia(zoomPoint);
				const requestedPosition = {
					x: zoomTarget.x * newZoom - zoomPoint.x,
					y: zoomTarget.y * newZoom - zoomPoint.y
				};
				const newPosition = this.props.restrictPosition ? restrictPosition(requestedPosition, this.mediaSize, this.state.cropSize, newZoom, this.props.rotation) : requestedPosition;
				this.props.onCropChange(newPosition);
			}
			this.props.onZoomChange(newZoom);
		};
		this.getCropData = () => {
			if (!this.state.cropSize) return null;
			return computeCroppedArea(this.props.restrictPosition ? restrictPosition(this.props.crop, this.mediaSize, this.state.cropSize, this.props.zoom, this.props.rotation) : this.props.crop, this.mediaSize, this.state.cropSize, this.getAspect(), this.props.zoom, this.props.rotation, this.props.restrictPosition);
		};
		this.emitCropData = () => {
			if (this.resizeEmitTimer) {
				clearTimeout(this.resizeEmitTimer);
				this.resizeEmitTimer = null;
			}
			const cropData = this.getCropData();
			if (!cropData) return;
			const { croppedAreaPercentages, croppedAreaPixels } = cropData;
			if (this.props.onCropComplete) this.props.onCropComplete(croppedAreaPercentages, croppedAreaPixels);
			if (this.props.onCropAreaChange) this.props.onCropAreaChange(croppedAreaPercentages, croppedAreaPixels);
		};
		this.emitCropAreaChange = () => {
			const cropData = this.getCropData();
			if (!cropData) return;
			const { croppedAreaPercentages, croppedAreaPixels } = cropData;
			if (this.props.onCropAreaChange) this.props.onCropAreaChange(croppedAreaPercentages, croppedAreaPixels);
		};
		this.recomputeCropPosition = ({ isResizeTriggered = false } = {}) => {
			var _this$previousCropSiz, _this$previousCropSiz2;
			if (!this.state.cropSize) return;
			let adjustedCrop = this.props.crop;
			if (this.isInitialized && ((_this$previousCropSiz = this.previousCropSize) === null || _this$previousCropSiz === void 0 ? void 0 : _this$previousCropSiz.width) && ((_this$previousCropSiz2 = this.previousCropSize) === null || _this$previousCropSiz2 === void 0 ? void 0 : _this$previousCropSiz2.height)) {
				if (Math.abs(this.previousCropSize.width - this.state.cropSize.width) > 1e-6 || Math.abs(this.previousCropSize.height - this.state.cropSize.height) > 1e-6) {
					const scaleX = this.state.cropSize.width / this.previousCropSize.width;
					const scaleY = this.state.cropSize.height / this.previousCropSize.height;
					adjustedCrop = {
						x: this.props.crop.x * scaleX,
						y: this.props.crop.y * scaleY
					};
				}
			}
			const newPosition = this.props.restrictPosition ? restrictPosition(adjustedCrop, this.mediaSize, this.state.cropSize, this.props.zoom, this.props.rotation) : adjustedCrop;
			this.previousCropSize = this.state.cropSize;
			this.props.onCropChange(newPosition);
			if (isResizeTriggered) this.debouncedEmitCropData();
			else this.emitCropData();
		};
		this.debouncedEmitCropData = () => {
			if (!this.currentWindow) return;
			if (this.resizeEmitTimer) clearTimeout(this.resizeEmitTimer);
			this.resizeEmitTimer = this.currentWindow.setTimeout(() => {
				this.emitCropData();
			}, RESIZE_EMIT_DEBOUNCE_TIME);
		};
		this.onKeyDown = (event) => {
			const { crop, onCropChange, keyboardStep, zoom, rotation } = this.props;
			let step = keyboardStep;
			if (!this.state.cropSize) return;
			if (event.shiftKey) step *= .2;
			let newCrop = _objectSpread2({}, crop);
			switch (event.key) {
				case "ArrowUp":
					newCrop.y -= step;
					event.preventDefault();
					break;
				case "ArrowDown":
					newCrop.y += step;
					event.preventDefault();
					break;
				case "ArrowLeft":
					newCrop.x -= step;
					event.preventDefault();
					break;
				case "ArrowRight":
					newCrop.x += step;
					event.preventDefault();
					break;
				default: return;
			}
			if (this.props.restrictPosition) newCrop = restrictPosition(newCrop, this.mediaSize, this.state.cropSize, zoom, rotation);
			if (!event.repeat) {
				var _this$props$onInterac5, _this$props5;
				(_this$props$onInterac5 = (_this$props5 = this.props).onInteractionStart) === null || _this$props$onInterac5 === void 0 || _this$props$onInterac5.call(_this$props5, { source: "keyboard" });
			}
			onCropChange(newCrop);
		};
		this.onKeyUp = (event) => {
			var _this$props$onInterac6, _this$props6;
			switch (event.key) {
				case "ArrowUp":
				case "ArrowDown":
				case "ArrowLeft":
				case "ArrowRight":
					event.preventDefault();
					break;
				default: return;
			}
			this.emitCropData();
			(_this$props$onInterac6 = (_this$props6 = this.props).onInteractionEnd) === null || _this$props$onInterac6 === void 0 || _this$props$onInterac6.call(_this$props6, { source: "keyboard" });
		};
	}
	componentDidMount() {
		if (!this.currentDoc || !this.currentWindow) return;
		if (this.containerRef) {
			if (this.containerRef.ownerDocument) this.currentDoc = this.containerRef.ownerDocument;
			if (this.currentDoc.defaultView) this.currentWindow = this.currentDoc.defaultView;
			this.initResizeObserver();
			if (typeof window.ResizeObserver === "undefined") this.currentWindow.addEventListener("resize", this.onWindowResize);
			this.props.zoomWithScroll && this.containerRef.addEventListener("wheel", this.onWheel, { passive: false });
			this.containerRef.addEventListener("gesturestart", this.onGestureStart);
		}
		this.currentDoc.addEventListener("scroll", this.onScroll);
		if (!this.props.disableAutomaticStylesInjection) {
			this.styleRef = this.currentDoc.createElement("style");
			this.styleRef.setAttribute("type", "text/css");
			if (this.props.nonce) this.styleRef.setAttribute("nonce", this.props.nonce);
			this.styleRef.innerHTML = styles_default;
			this.currentDoc.head.appendChild(this.styleRef);
		}
		if (this.imageRef.current && this.imageRef.current.complete) this.onMediaLoad();
		if (this.props.setImageRef) this.props.setImageRef(this.imageRef);
		if (this.props.setVideoRef) this.props.setVideoRef(this.videoRef);
		if (this.props.setCropperRef) this.props.setCropperRef(this.cropperRef);
	}
	componentWillUnmount() {
		var _this$resizeObserver;
		if (!this.currentDoc || !this.currentWindow) return;
		if (typeof window.ResizeObserver === "undefined") this.currentWindow.removeEventListener("resize", this.onWindowResize);
		(_this$resizeObserver = this.resizeObserver) === null || _this$resizeObserver === void 0 || _this$resizeObserver.disconnect();
		if (this.resizeEmitTimer) clearTimeout(this.resizeEmitTimer);
		if (this.containerRef) this.containerRef.removeEventListener("gesturestart", this.preventZoomSafari);
		if (this.styleRef) {
			var _this$styleRef$parent;
			(_this$styleRef$parent = this.styleRef.parentNode) === null || _this$styleRef$parent === void 0 || _this$styleRef$parent.removeChild(this.styleRef);
		}
		this.cleanEvents();
		this.props.zoomWithScroll && this.clearScrollEvent();
	}
	componentDidUpdate(prevProps) {
		var _prevProps$cropSize, _this$props$cropSize, _prevProps$cropSize2, _this$props$cropSize2, _prevProps$crop, _this$props$crop, _prevProps$crop2, _this$props$crop2;
		if (prevProps.rotation !== this.props.rotation) {
			this.computeSizes();
			this.recomputeCropPosition();
		} else if (prevProps.aspect !== this.props.aspect) this.computeSizes();
		else if (prevProps.objectFit !== this.props.objectFit) this.computeSizes();
		else if (prevProps.zoom !== this.props.zoom) this.recomputeCropPosition();
		else if (((_prevProps$cropSize = prevProps.cropSize) === null || _prevProps$cropSize === void 0 ? void 0 : _prevProps$cropSize.height) !== ((_this$props$cropSize = this.props.cropSize) === null || _this$props$cropSize === void 0 ? void 0 : _this$props$cropSize.height) || ((_prevProps$cropSize2 = prevProps.cropSize) === null || _prevProps$cropSize2 === void 0 ? void 0 : _prevProps$cropSize2.width) !== ((_this$props$cropSize2 = this.props.cropSize) === null || _this$props$cropSize2 === void 0 ? void 0 : _this$props$cropSize2.width)) this.computeSizes();
		else if (((_prevProps$crop = prevProps.crop) === null || _prevProps$crop === void 0 ? void 0 : _prevProps$crop.x) !== ((_this$props$crop = this.props.crop) === null || _this$props$crop === void 0 ? void 0 : _this$props$crop.x) || ((_prevProps$crop2 = prevProps.crop) === null || _prevProps$crop2 === void 0 ? void 0 : _prevProps$crop2.y) !== ((_this$props$crop2 = this.props.crop) === null || _this$props$crop2 === void 0 ? void 0 : _this$props$crop2.y)) this.emitCropAreaChange();
		if (prevProps.zoomWithScroll !== this.props.zoomWithScroll && this.containerRef) this.props.zoomWithScroll ? this.containerRef.addEventListener("wheel", this.onWheel, { passive: false }) : this.clearScrollEvent();
		if (prevProps.video !== this.props.video) {
			var _this$videoRef$curren3;
			(_this$videoRef$curren3 = this.videoRef.current) === null || _this$videoRef$curren3 === void 0 || _this$videoRef$curren3.load();
		}
		const objectFit = this.getObjectFit();
		if (objectFit !== this.state.mediaObjectFit) this.setState({ mediaObjectFit: objectFit }, this.computeSizes);
	}
	getAspect() {
		const { cropSize, aspect } = this.props;
		if (cropSize) return cropSize.width / cropSize.height;
		return aspect;
	}
	getObjectFit() {
		if (this.props.objectFit === "cover") {
			if ((this.imageRef.current || this.videoRef.current) && this.containerRef) {
				var _this$imageRef$curren3, _this$videoRef$curren4, _this$imageRef$curren4, _this$videoRef$curren5;
				this.containerRect = this.containerRef.getBoundingClientRect();
				const containerAspect = this.containerRect.width / this.containerRect.height;
				return (((_this$imageRef$curren3 = this.imageRef.current) === null || _this$imageRef$curren3 === void 0 ? void 0 : _this$imageRef$curren3.naturalWidth) || ((_this$videoRef$curren4 = this.videoRef.current) === null || _this$videoRef$curren4 === void 0 ? void 0 : _this$videoRef$curren4.videoWidth) || 0) / (((_this$imageRef$curren4 = this.imageRef.current) === null || _this$imageRef$curren4 === void 0 ? void 0 : _this$imageRef$curren4.naturalHeight) || ((_this$videoRef$curren5 = this.videoRef.current) === null || _this$videoRef$curren5 === void 0 ? void 0 : _this$videoRef$curren5.videoHeight) || 0) < containerAspect ? "horizontal-cover" : "vertical-cover";
			}
			return "horizontal-cover";
		}
		return this.props.objectFit;
	}
	onPinchStart(e) {
		const pointA = Cropper.getTouchPoint(e.touches[0]);
		const pointB = Cropper.getTouchPoint(e.touches[1]);
		this.lastPinchDistance = getDistanceBetweenPoints(pointA, pointB);
		this.lastPinchRotation = getRotationBetweenPoints(pointA, pointB);
		this.onDragStart(getCenter(pointA, pointB), "touch");
	}
	onPinchMove(e) {
		if (!this.currentDoc || !this.currentWindow) return;
		const pointA = Cropper.getTouchPoint(e.touches[0]);
		const pointB = Cropper.getTouchPoint(e.touches[1]);
		const center = getCenter(pointA, pointB);
		this.onDrag(center);
		if (this.rafPinchTimeout) this.currentWindow.cancelAnimationFrame(this.rafPinchTimeout);
		this.rafPinchTimeout = this.currentWindow.requestAnimationFrame(() => {
			const distance = getDistanceBetweenPoints(pointA, pointB);
			const newZoom = this.props.zoom * (distance / this.lastPinchDistance);
			this.setNewZoom(newZoom, center, { shouldUpdatePosition: false });
			this.lastPinchDistance = distance;
			const rotation = getRotationBetweenPoints(pointA, pointB);
			const newRotation = this.props.rotation + (rotation - this.lastPinchRotation);
			this.props.onRotationChange && this.props.onRotationChange(newRotation);
			this.lastPinchRotation = rotation;
		});
	}
	render() {
		var _this$state$mediaObje2;
		const { image, video, mediaProps, cropperProps, transform, crop: { x, y }, rotation, zoom, cropShape, showGrid, roundCropAreaPixels, style: { containerStyle, cropAreaStyle, mediaStyle }, classes: { containerClassName, cropAreaClassName, mediaClassName } } = this.props;
		const objectFit = (_this$state$mediaObje2 = this.state.mediaObjectFit) !== null && _this$state$mediaObje2 !== void 0 ? _this$state$mediaObje2 : this.getObjectFit();
		return /* @__PURE__ */ import_react.createElement("div", {
			onMouseDown: this.onMouseDown,
			onTouchStart: this.onTouchStart,
			ref: (el) => this.containerRef = el,
			"data-testid": "container",
			style: containerStyle,
			className: classNames("reactEasyCrop_Container", containerClassName)
		}, image ? /* @__PURE__ */ import_react.createElement("img", _objectSpread2(_objectSpread2({
			alt: "",
			className: classNames("reactEasyCrop_Image", objectFit === "contain" && "reactEasyCrop_Contain", objectFit === "horizontal-cover" && "reactEasyCrop_Cover_Horizontal", objectFit === "vertical-cover" && "reactEasyCrop_Cover_Vertical", mediaClassName)
		}, mediaProps), {}, {
			src: image,
			ref: this.imageRef,
			style: _objectSpread2(_objectSpread2({}, mediaStyle), {}, { transform: transform || `translate(${x}px, ${y}px) rotate(${rotation}deg) scale(${zoom})` }),
			onLoad: this.onMediaLoad
		})) : video && /* @__PURE__ */ import_react.createElement("video", _objectSpread2(_objectSpread2({
			autoPlay: true,
			playsInline: true,
			loop: true,
			muted: true,
			className: classNames("reactEasyCrop_Video", objectFit === "contain" && "reactEasyCrop_Contain", objectFit === "horizontal-cover" && "reactEasyCrop_Cover_Horizontal", objectFit === "vertical-cover" && "reactEasyCrop_Cover_Vertical", mediaClassName)
		}, mediaProps), {}, {
			ref: this.videoRef,
			onLoadedMetadata: this.onMediaLoad,
			style: _objectSpread2(_objectSpread2({}, mediaStyle), {}, { transform: transform || `translate(${x}px, ${y}px) rotate(${rotation}deg) scale(${zoom})` }),
			controls: false
		}), (Array.isArray(video) ? video : [{ src: video }]).map((item) => /* @__PURE__ */ import_react.createElement("source", _objectSpread2({ key: item.src }, item)))), this.state.cropSize && /* @__PURE__ */ import_react.createElement("div", _objectSpread2({
			ref: this.cropperRef,
			style: _objectSpread2(_objectSpread2({}, cropAreaStyle), {}, {
				width: roundCropAreaPixels ? Math.round(this.state.cropSize.width) : this.state.cropSize.width,
				height: roundCropAreaPixels ? Math.round(this.state.cropSize.height) : this.state.cropSize.height
			}),
			tabIndex: 0,
			onKeyDown: this.onKeyDown,
			onKeyUp: this.onKeyUp,
			"data-testid": "cropper",
			className: classNames("reactEasyCrop_CropArea", cropShape === "round" && "reactEasyCrop_CropAreaRound", showGrid && "reactEasyCrop_CropAreaGrid", cropAreaClassName)
		}, cropperProps)));
	}
};
Cropper.defaultProps = {
	zoom: 1,
	rotation: 0,
	aspect: 4 / 3,
	maxZoom: MAX_ZOOM,
	minZoom: MIN_ZOOM,
	cropShape: "rect",
	objectFit: "contain",
	showGrid: true,
	style: {},
	classes: {},
	mediaProps: {},
	cropperProps: {},
	zoomSpeed: 1,
	restrictPosition: true,
	zoomWithScroll: true,
	keyboardStep: KEYBOARD_STEP
};
Cropper.getMousePoint = (e) => ({
	x: Number(e.clientX),
	y: Number(e.clientY)
});
Cropper.getTouchPoint = (touch) => ({
	x: Number(touch.clientX),
	y: Number(touch.clientY)
});
var src_default = Cropper;
//#endregion
//#region resources/js/features/printing/settings/ConfirmDialog.tsx
var import_jsx_runtime = require_jsx_runtime();
/**
* A small confirmation dialog for destructive actions. Replaces `window.confirm`
* so the prompt is styled, keyboard-trapped and reachable on touch, and so the
* destructive button can carry a clear verb.
*/
function ConfirmDialog({ open, title, description, confirmLabel, onConfirm, onCancel }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (v) => {
			if (!v) onCancel();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
				className: "text-base",
				children: title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
				className: "text-xs",
				children: description
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "outline",
					className: "min-h-11 sm:min-h-0",
					onClick: onCancel,
					children: "Cancel"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "destructive",
					className: "min-h-11 sm:min-h-0",
					onClick: onConfirm,
					children: confirmLabel
				})]
			})]
		})
	});
}
//#endregion
//#region resources/js/features/printing/settings/BrandingDialog.tsx
function BrandingDialog({ open, onOpenChange, branding, onSaved }) {
	const logo = branding?.business_logo ?? "";
	const identity = {
		business_name: branding?.business_name ?? "",
		address: branding?.address ?? "",
		phone: branding?.phone ?? "",
		email: branding?.email ?? "",
		website: branding?.website ?? "",
		tax_number: branding?.tax_number ?? ""
	};
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [previewUrl, setPreviewUrl] = (0, import_react.useState)("");
	const [cropPoint, setCropPoint] = (0, import_react.useState)({
		x: 0,
		y: 0
	});
	const [zoom, setZoom] = (0, import_react.useState)(1);
	const [area, setArea] = (0, import_react.useState)(null);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(identity);
	const [savingIdentity, setSavingIdentity] = (0, import_react.useState)(false);
	const [confirmRemoveLogo, setConfirmRemoveLogo] = (0, import_react.useState)(false);
	const fileInput = (0, import_react.useRef)(null);
	const identityDirty = JSON.stringify(draft) !== JSON.stringify(identity);
	(0, import_react.useEffect)(() => {
		if (open) setDraft(identity);
	}, [open]);
	const cancelCrop = () => {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		setSelected(null);
		setPreviewUrl("");
		setArea(null);
		setCropPoint({
			x: 0,
			y: 0
		});
		setZoom(1);
	};
	const handleOpenChange = (next) => {
		if (!next) cancelCrop();
		onOpenChange(next);
	};
	const openFile = (file) => {
		if (!file) return;
		if (![
			"image/jpeg",
			"image/png",
			"image/webp"
		].includes(file.type)) {
			toast.error("The logo must be a JPG, PNG or WebP image");
			return;
		}
		if (file.size > 2 * 1024 * 1024) {
			toast.error("The logo must be 2 MB or smaller");
			return;
		}
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		setSelected(file);
		setPreviewUrl(URL.createObjectURL(file));
		setCropPoint({
			x: 0,
			y: 0
		});
		setZoom(1);
		setArea(null);
	};
	const saveLogo = () => {
		if (!selected || area === null) return;
		setBusy(true);
		const body = new FormData();
		body.append("logo", selected);
		body.append("crop_x", String(Math.round(area.x)));
		body.append("crop_y", String(Math.round(area.y)));
		body.append("crop_width", String(Math.round(area.width)));
		body.append("crop_height", String(Math.round(area.height)));
		router3.post("/company/branding/logo", body, {
			preserveScroll: true,
			onSuccess: () => {
				toast.success("Logo cropped and saved");
				cancelCrop();
				onSaved();
			},
			onError: () => toast.error("The logo could not be saved"),
			onFinish: () => setBusy(false)
		});
	};
	const removeLogo = () => {
		router3.delete("/company/branding/logo", {
			preserveScroll: true,
			onSuccess: () => {
				toast.success("Logo removed");
				onSaved();
			},
			onError: () => toast.error("The logo could not be removed")
		});
	};
	const saveIdentity = () => {
		if (!draft.business_name.trim()) {
			toast.error("The business name is what every document is headed with");
			return;
		}
		setSavingIdentity(true);
		router3.put("/company/settings", { business: draft }, {
			preserveScroll: true,
			onSuccess: () => {
				toast.success("Business identity saved");
				onSaved();
			},
			onError: () => toast.error("The identity could not be saved"),
			onFinish: () => setSavingIdentity(false)
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: handleOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Business branding" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
					className: "text-xs",
					children: "The name, contact details and logo every document opens with. Per-document logo size and alignment live in each profile."
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-white",
							children: logo ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: logo,
								alt: "Business logo",
								className: "max-h-14 max-w-14 object-contain"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-1 text-center text-[10px] text-muted-foreground",
								children: "No logo"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate font-medium",
								children: identity.business_name || "Business branding"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "A square crop prints cleanly at any logo width."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									ref: fileInput,
									type: "file",
									accept: "image/jpeg,image/png,image/webp",
									className: "sr-only",
									onChange: (event) => openFile(event.target.files?.[0])
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "outline",
									className: "min-h-11 sm:min-h-0",
									onClick: () => fileInput.current?.click(),
									children: logo ? "Replace logo" : "Upload logo"
								}),
								logo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "ghost",
									className: "min-h-11 text-red-600 hover:text-red-700 sm:min-h-0",
									onClick: () => setConfirmRemoveLogo(true),
									children: "Remove"
								})
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IdentityField, {
							label: "Business name",
							value: draft.business_name,
							onChange: (value) => setDraft({
								...draft,
								business_name: value
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IdentityField, {
							label: "Phone",
							value: draft.phone,
							onChange: (value) => setDraft({
								...draft,
								phone: value
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IdentityField, {
							label: "Email",
							type: "email",
							value: draft.email,
							onChange: (value) => setDraft({
								...draft,
								email: value
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IdentityField, {
							label: "Address",
							value: draft.address,
							onChange: (value) => setDraft({
								...draft,
								address: value
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IdentityField, {
							label: "Website",
							value: draft.website,
							onChange: (value) => setDraft({
								...draft,
								website: value
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IdentityField, {
							label: "Tax / NTN number",
							value: draft.tax_number,
							onChange: (value) => setDraft({
								...draft,
								tax_number: value
							})
						})
					]
				}),
				identityDirty && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "ghost",
						className: "min-h-11 sm:min-h-0",
						onClick: () => setDraft(identity),
						children: "Discard"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						className: "min-h-11 sm:min-h-0",
						onClick: saveIdentity,
						disabled: savingIdentity,
						children: savingIdentity ? "Saving…" : "Save identity"
					})]
				}),
				selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg border p-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-2 flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium",
								children: "Position your logo"
							}), area && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-muted-foreground",
								children: [
									Math.round(area.width),
									" × ",
									Math.round(area.height),
									" px"
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "relative h-56 overflow-hidden rounded-md bg-[repeating-conic-gradient(#f3f4f6_0%_25%,#ffffff_0%_50%)] bg-[length:16px_16px] sm:h-64",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(src_default, {
								image: previewUrl,
								crop: cropPoint,
								zoom,
								minZoom: .5,
								maxZoom: 4,
								onCropChange: setCropPoint,
								onZoomChange: setZoom,
								onCropComplete: (_, pixels) => setArea(pixels),
								showGrid: true
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 flex items-center gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomOut, { className: "size-4 shrink-0 text-muted-foreground" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: .5,
									max: 4,
									step: .05,
									value: zoom,
									onChange: (event) => setZoom(Number(event.target.value)),
									className: "flex-1 accent-teal-600",
									"aria-label": "Zoom"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomIn, { className: "size-4 shrink-0 text-muted-foreground" })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: "ghost",
								className: "min-h-11 sm:min-h-0",
								onClick: cancelCrop,
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								className: "min-h-11 sm:min-h-0",
								onClick: saveLogo,
								disabled: busy || area === null,
								children: busy ? "Saving…" : "Crop & save"
							})]
						})
					]
				})
			]
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
		open: confirmRemoveLogo,
		title: "Remove the logo?",
		description: "Documents will open with the business name only. You can upload a new logo at any time.",
		confirmLabel: "Remove logo",
		onCancel: () => setConfirmRemoveLogo(false),
		onConfirm: () => {
			setConfirmRemoveLogo(false);
			removeLogo();
		}
	})] });
}
function IdentityField({ label, value, onChange, type = "text" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs font-medium text-muted-foreground",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type,
			value,
			onChange: (event) => onChange(event.target.value),
			className: "mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
		})]
	});
}
//#endregion
//#region resources/js/features/printing/settings/DocumentTypeTabs.tsx
/**
* Compact document-type selector. Six tabs fit on desktop and scroll
* horizontally on narrow screens, so the active document type is always
* identifiable without a wall of cards.
*/
function DocumentTypeTabs({ types, profiles, activeType, onSelect }) {
	const refs = (0, import_react.useRef)({});
	const select = (id) => onSelect(id) !== false;
	const onKeyDown = (event, index) => {
		if (![
			"ArrowLeft",
			"ArrowRight",
			"Home",
			"End"
		].includes(event.key)) return;
		event.preventDefault();
		let nextIndex = index;
		if (event.key === "ArrowLeft") nextIndex = (index - 1 + types.length) % types.length;
		if (event.key === "ArrowRight") nextIndex = (index + 1) % types.length;
		if (event.key === "Home") nextIndex = 0;
		if (event.key === "End") nextIndex = types.length - 1;
		const nextType = types[nextIndex];
		if (!nextType) return;
		if (select(nextType.id)) requestAnimationFrame(() => refs.current[nextType.id]?.focus());
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "tablist",
		"aria-label": "Document types",
		className: "flex min-w-0 gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
		children: types.map((type, index) => {
			const active = type.id === activeType;
			const defaultProfile = (profiles[type.id] ?? []).find((profile) => profile.is_default);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				ref: (node) => {
					refs.current[type.id] = node;
				},
				type: "button",
				role: "tab",
				id: `doc-type-${type.id}`,
				"aria-selected": active,
				"aria-controls": "printing-workspace",
				tabIndex: active ? 0 : -1,
				onClick: () => select(type.id),
				onKeyDown: (event) => onKeyDown(event, index),
				className: cn("min-h-11 shrink-0 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", active ? "border-teal-600 bg-teal-600/10 text-teal-800 dark:text-teal-200" : "border-border bg-background text-foreground hover:bg-muted/50"),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block whitespace-nowrap text-sm font-medium",
					children: type.label
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block max-w-[11rem] truncate text-[11px] text-muted-foreground",
					children: defaultProfile?.name ?? "No default profile"
				})]
			}, type.id);
		})
	});
}
//#endregion
//#region resources/js/features/printing/settings/PreviewPanel.tsx
function PreviewPanel({ preview, items, previewLoading, previewReal, previewProfileId, profiles, editingName, activeTypeLabel, onRealChange, onProfileChange, fullScreen = false, className }) {
	const [zoom, setZoom] = (0, import_react.useState)(1);
	(0, import_react.useEffect)(() => {
		setZoom(1);
	}, [preview?.document.document_type]);
	const selectedProfileId = previewProfileId ?? profiles.find((profile) => profile.is_default)?.id ?? profiles[0]?.id;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("overflow-hidden rounded-xl border", fullScreen && "flex h-full flex-col", className),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2.5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					"aria-live": "polite",
					children: preview?.real ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 rounded-md bg-emerald-50 px-2 py-1 text-emerald-800",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "size-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs font-medium",
							children: ["Actual document", preview.realLabel ? ` · ${preview.realLabel}` : ""]
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 rounded-md bg-amber-50 px-2 py-1 text-amber-900",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "size-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs font-medium",
							children: ["Sample data — not a real transaction", previewReal && preview && !preview.realAvailable && ` · no ${activeTypeLabel} recorded yet`]
						})]
					})
				}),
				previewLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-3.5 animate-spin text-muted-foreground" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 lg:ml-auto",
					children: [
						editingName ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "max-w-[14rem] truncate text-xs text-muted-foreground",
							children: ["Editing: ", editingName || "Untitled profile"]
						}) : profiles.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: selectedProfileId,
							onChange: (event) => onProfileChange(Number(event.target.value)),
							className: "min-h-11 max-w-[12rem] rounded-md border bg-background px-2 text-xs sm:min-h-0",
							"aria-label": "Profile to preview",
							children: profiles.map((profile) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: profile.id,
								children: [profile.name, profile.is_default ? " (default)" : ""]
							}, profile.id))
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: previewReal ? "outline" : "secondary",
								size: "sm",
								className: "min-h-11 sm:min-h-0",
								onClick: () => onRealChange(false),
								children: "Sample"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								type: "button",
								variant: previewReal ? "secondary" : "outline",
								size: "sm",
								className: "min-h-11 sm:min-h-0",
								"aria-label": "Latest real document",
								onClick: () => onRealChange(true),
								children: "Latest"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex items-center rounded-md border",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									type: "button",
									variant: "ghost",
									size: "icon-touch",
									className: "rounded-r-none sm:size-8",
									"aria-label": "Zoom out",
									disabled: zoom <= .5,
									onClick: () => setZoom((value) => Math.max(.5, Math.round((value - .1) * 10) / 10)),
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
									onClick: () => setZoom((value) => Math.min(2, Math.round((value + .1) * 10) / 10)),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ZoomIn, { className: "size-4" })
								})
							]
						})
					]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: cn("overflow-auto bg-muted/40 p-4 sm:p-6", fullScreen ? "min-h-0 flex-1" : "max-h-[calc(100vh-14rem)]"),
			children: preview ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewDocument, {
				document: preview.document,
				sample: preview.sample,
				items,
				zoom
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex min-h-48 flex-col items-center justify-center gap-2 text-center",
				children: previewLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "size-5 animate-spin text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "Rendering preview…"
				})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: "Preview unavailable"
				})
			})
		})]
	});
}
function PreviewSheet({ open, onOpenChange, ...panelProps }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			showCloseButton: false,
			className: "inset-0 top-0 left-0 flex h-[100dvh] max-h-[100dvh] w-auto max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-none",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, {
				className: "flex shrink-0 flex-row items-center justify-between gap-3 border-b px-4 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
					className: "text-base",
					children: "Document preview"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
					className: "text-xs",
					children: "Sample data or your latest document, at the profile's real paper size."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "button",
					variant: "ghost",
					size: "icon-touch",
					"aria-label": "Close preview",
					onClick: () => onOpenChange(false),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-4" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "min-h-0 flex-1 p-3 sm:p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewPanel, {
					...panelProps,
					fullScreen: true
				})
			})]
		})
	});
}
/**
* The preview paper.
*
* Drawn at the profile's real width in millimetres. Sheet paper shows page
* break guides every page height, because a sheet document spans pages; a roll
* shows none, because a roll is one continuous page — the same reason the PDF
* engine grows thermal pages instead of paginating them.
*/
function PreviewDocument({ document: ctx, sample, items, zoom }) {
	const isRoll = ctx.paper.kind === "roll";
	const pageHeightMm = ctx.paper.heightMm ?? 0;
	const guideStyle = (0, import_react.useMemo)(() => ({ __html: isRoll || pageHeightMm === 0 ? "" : `.preview-page-guide { border-bottom: 1px dashed #a8a29e; position: relative; }
         .preview-page-guide span { position: absolute; right: 2mm; top: -8px; font-size: 8px; color: #a8a29e; }` }), [isRoll, pageHeightMm]);
	const guideCount = !isRoll && pageHeightMm > 0 ? Math.max(1, Math.ceil(1400 / pageHeightMm)) : 0;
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
	const MM_TO_PX = 96 / 25.4;
	const paperPx = ctx.paper.widthMm * MM_TO_PX;
	const scale = (frameWidth > 0 ? Math.min(1, frameWidth / paperPx) : 1) * zoom;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: frameRef,
		className: "w-full",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { dangerouslySetInnerHTML: { __html: guideStyle } }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mx-auto",
				style: {
					width: paperPx * scale,
					height: paperHeight > 0 ? paperHeight * scale : void 0
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					ref: paperRef,
					className: `print-paper ${isRoll ? "paper-roll paper-thermal border-x border-dashed" : ""} bg-white shadow-sm print:shadow-none origin-top-left`,
					style: {
						width: `${ctx.paper.widthMm}mm`,
						transform: `scale(${scale})`
					},
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentBody, {
						document: ctx,
						transaction: sample,
						items,
						variant: variantForDocument(ctx)
					})
				})
			}),
			guideCount > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-2",
				style: {
					width: paperPx * scale,
					margin: "0 auto"
				},
				children: Array.from({ length: guideCount - 1 }).map((_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "preview-page-guide",
					style: { height: pageHeightMm * MM_TO_PX * scale },
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["page ", i + 2] })
				}, i))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-center text-[10px] text-muted-foreground",
				children: [scale !== 1 ? `Shown at ${Math.round(scale * 100)}% — paper is ${ctx.paper.widthMm} mm wide and breaks exactly as printed.` : `Paper is ${ctx.paper.widthMm} mm wide and breaks exactly as printed.`, ctx.config.visibility.show_print_date && " The print date appears only on paper."]
			})
		]
	});
}
//#endregion
//#region resources/js/features/printing/settings/types.ts
var VISIBILITY_SECTIONS = [
	{
		title: "Business identity",
		keys: [
			["show_business_logo", "Logo"],
			["show_business_name", "Business name"],
			["show_business_address", "Address"],
			["show_business_phone", "Phone"],
			["show_business_email", "Email"],
			["show_business_website", "Website"],
			["show_tax_number", "Tax number"]
		]
	},
	{
		title: "Transaction",
		keys: [
			["show_document_number", "Document number"],
			["show_date", "Date"],
			["show_time", "Time"],
			["show_party_name", "Customer / supplier"],
			["show_party_phone", "Party phone"],
			["show_party_address", "Party address"],
			["show_prepared_by", "Prepared by"],
			["show_payment_status", "Payment status"],
			["show_payment_method", "Payment method"]
		]
	},
	{
		title: "Line items",
		keys: [
			["show_item_sku", "SKU"],
			["show_item_barcode", "Barcode"],
			["show_item_unit", "Unit"],
			["show_item_price", "Unit price"],
			["show_item_discount", "Discount"]
		]
	},
	{
		title: "Financial summary",
		keys: [
			["show_subtotal", "Subtotal"],
			["show_discount", "Discount"],
			["show_grand_total", "Grand total"],
			["show_amount_tendered", "Amount tendered"],
			["show_amount_applied", "Amount applied"],
			["show_advance", "Advance held"],
			["show_change", "Change returned"],
			["show_outstanding", "Outstanding"]
		]
	},
	{
		title: "Footer",
		keys: [
			["show_header_text", "Header message"],
			["show_footer_text", "Footer message"],
			["show_terms", "Notes & terms"],
			["show_signatures", "Signature block"],
			["show_print_date", "Printed date"]
		]
	}
];
/**
* The fields most businesses print. Kept deliberately small: the editor shows
* these first, and everything else lives under Advanced so a profile is not a
* wall of 34 checkboxes.
*/
var RECOMMENDED_FIELDS = [
	{
		title: "Business identity",
		keys: [
			["show_business_logo", "Logo"],
			["show_business_name", "Business name"],
			["show_business_address", "Address"],
			["show_business_phone", "Phone"]
		]
	},
	{
		title: "Transaction",
		keys: [
			["show_document_number", "Document number"],
			["show_date", "Date"],
			["show_party_name", "Customer / supplier"],
			["show_payment_status", "Payment status"]
		]
	},
	{
		title: "Items and totals",
		keys: [
			["show_item_unit", "Unit"],
			["show_item_price", "Unit price"],
			["show_grand_total", "Grand total"]
		]
	},
	{
		title: "Footer",
		keys: [["show_terms", "Notes & terms"]]
	}
];
var RECOMMENDED_KEY_SET = new Set(RECOMMENDED_FIELDS.flatMap((group) => group.keys.map(([key]) => key)));
var ADVANCED_SECTIONS = VISIBILITY_SECTIONS.map((section) => ({
	title: section.title,
	keys: section.keys.filter(([key]) => !RECOMMENDED_KEY_SET.has(key))
})).filter((section) => section.keys.length > 0);
/**
* The starting visibility for a new profile. Recommended fields are on;
* a handful of always-useful extras (tax number, subtotal, notes) are on too.
*/
function recommendedVisibility() {
	const visibility = {};
	for (const section of VISIBILITY_SECTIONS) for (const [key] of section.keys) visibility[key] = RECOMMENDED_KEY_SET.has(key);
	Object.assign(visibility, {
		show_tax_number: true,
		show_item_discount: true,
		show_subtotal: true,
		show_discount: true,
		show_amount_applied: true,
		show_header_text: true,
		show_footer_text: true
	});
	return visibility;
}
/** A document type's paper options, filtered to what it can actually print on. */
function formatsFor(type, paperFormats) {
	return Object.values(paperFormats).filter((f) => type.formats.includes(f.id));
}
/**
* A legacy thermal alias displays and selects as its canonical width.
* The stored id is left alone until the customer explicitly picks a card.
*/
function canonicalPaperId(id, paperFormats) {
	return paperFormats[id]?.aliasOf ?? id;
}
function draftFor(type, profile) {
	const base = {
		id: profile?.id ?? null,
		name: profile?.name ?? "",
		document_type: profile?.document_type ?? type.id,
		paper_format: profile?.paper_format ?? type.defaultFormat,
		layout: profile?.layout ?? type.defaultLayout,
		is_default: profile?.is_default ?? false,
		custom_width_mm: profile?.custom_width_mm != null ? String(profile.custom_width_mm) : "",
		custom_height_mm: profile?.custom_height_mm != null ? String(profile.custom_height_mm) : ""
	};
	const storedVisibility = profile?.config?.visibility ?? {};
	return {
		...base,
		visibility: profile ? { ...storedVisibility } : recommendedVisibility(),
		text: {
			document_title: profile?.config?.text?.document_title ?? "",
			header_text: profile?.config?.text?.header_text ?? "",
			footer_text: profile?.config?.text?.footer_text ?? "",
			terms: profile?.config?.text?.terms ?? ""
		},
		branding: {
			logo_width_mm: profile?.config?.branding?.logo_width_mm != null ? String(profile.config.branding.logo_width_mm) : "34",
			logo_align: profile?.config?.branding?.logo_align ?? "left"
		}
	};
}
function payload(draft) {
	return {
		name: draft.name,
		document_type: draft.document_type,
		paper_format: draft.paper_format,
		layout: draft.layout,
		is_default: draft.is_default,
		custom_width_mm: draft.paper_format === "custom" && draft.custom_width_mm !== "" ? Number(draft.custom_width_mm) : null,
		custom_height_mm: draft.paper_format === "custom" && draft.custom_height_mm !== "" ? Number(draft.custom_height_mm) : null,
		config: {
			visibility: draft.visibility,
			text: Object.fromEntries(Object.entries(draft.text).map(([k, v]) => [k, v === "" ? null : v])),
			branding: {
				logo_width_mm: draft.branding.logo_width_mm !== "" ? Number(draft.branding.logo_width_mm) : 34,
				logo_align: draft.branding.logo_align
			}
		}
	};
}
/**
* Flatten a nested object into PHP-style bracket query params.
*
* `?config[visibility][show_subtotal]=false` arrives in Laravel as a real
* nested array; a JSON string in one param would not survive `$request->input()`.
*/
function flattenIntoParams(value, prefix, params) {
	if (value === null || value === void 0) return;
	if (typeof value === "object") {
		for (const [key, child] of Object.entries(value)) flattenIntoParams(child, `${prefix}[${key}]`, params);
		return;
	}
	params.set(prefix, String(value));
}
/** A one-line summary of how much a profile hides, for the profile row. */
function hiddenFieldsSummary(profile) {
	const visibility = profile?.config?.visibility ?? {};
	const hidden = Object.values(visibility).filter((value) => value === false).length;
	if (hidden === 0) return "All fields shown";
	return `${hidden} field${hidden === 1 ? "" : "s"} hidden`;
}
//#endregion
//#region resources/js/features/printing/settings/PaperFormatSelector.tsx
var CARD_GRID = "grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4";
/**
* Visual paper-size picker. The formats come from the document type's
* registry entry, so this only changes how the existing choices look — it
* never exposes a format the type cannot print on.
*/
function PaperFormatSelector({ formats, allFormats, value, onChange }) {
	const groupName = (0, import_react.useId)();
	const selectedValue = canonicalPaperId(value, allFormats);
	const sheets = formats.filter((format) => format.kind === "sheet");
	const rolls = formats.filter((format) => format.kind === "roll");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
		className: "min-w-0",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("legend", {
			className: "text-xs font-medium text-muted-foreground",
			children: "Paper size"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-1.5 space-y-3",
			children: [
				sheets.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormatGroup, {
					title: "Sheet paper",
					formats: sheets,
					groupName,
					value: selectedValue,
					onChange
				}),
				rolls.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormatGroup, {
					title: "Thermal rolls",
					formats: rolls,
					groupName,
					value: selectedValue,
					onChange
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: CARD_GRID,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormatCard, {
						groupName,
						id: "custom",
						label: "Custom",
						hint: "Your own size",
						checked: selectedValue === "custom",
						onChange
					})
				})
			]
		})]
	});
}
function FormatGroup({ title, formats, groupName, value, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground",
		children: title
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: CARD_GRID,
		children: formats.map((format) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormatCard, {
			groupName,
			id: format.id,
			label: format.label,
			hint: dimensionsFor(format),
			format,
			checked: value === format.id,
			onChange
		}, format.id))
	})] });
}
function FormatCard({ groupName, id, label, hint, format = null, checked, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "relative block h-full min-w-0 cursor-pointer",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				type: "radio",
				name: groupName,
				value: id,
				checked,
				onChange: () => onChange(id),
				className: "peer sr-only"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "flex h-full min-h-[104px] flex-col items-center gap-1 rounded-lg border bg-background p-2 text-center transition-colors hover:bg-muted/40 peer-checked:border-teal-600 peer-checked:bg-teal-600/5 peer-checked:ring-1 peer-checked:ring-teal-600 peer-focus-visible:ring-2 peer-focus-visible:ring-ring",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "flex h-14 w-full items-end justify-center",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaperIllustration, { format })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "w-full text-[11px] font-medium leading-tight",
						children: label
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "w-full text-[10px] leading-tight text-muted-foreground",
						children: hint
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"aria-hidden": "true",
				className: "absolute right-1.5 top-1.5 hidden size-4 items-center justify-center rounded-full bg-teal-600 text-white peer-checked:flex",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-2.5" })
			})
		]
	});
}
function dimensionsFor(format) {
	const width = millimetres(format.widthMm);
	if (format.kind === "roll") return `${width} mm wide`;
	return `${width} × ${millimetres(format.heightMm)} mm`;
}
function millimetres(value) {
	const number = Number(value);
	if (!Number.isFinite(number)) return "";
	return String(Math.round(number * 10) / 10);
}
function PaperIllustration({ format }) {
	if (!format) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomIllustration, {});
	return format.kind === "roll" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ThermalIllustration, { widthMm: Number(format.widthMm) || 80 }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetIllustration, {
		widthMm: Number(format.widthMm) || 210,
		heightMm: Number(format.heightMm) || 297
	});
}
/** Sheets are drawn to a common mm scale, so A5 is visibly smaller than A4. */
function SheetIllustration({ widthMm, heightMm }) {
	const scale = .17;
	const width = Math.round(widthMm * scale * 10) / 10;
	const height = Math.round(heightMm * scale * 10) / 10;
	const line = (fraction) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
		x1: width * .18,
		x2: width * .82,
		y1: height * fraction,
		y2: height * fraction,
		stroke: "currentColor",
		strokeWidth: "0.8",
		opacity: "0.35"
	}, fraction);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		width,
		height,
		viewBox: `0 0 ${width} ${height}`,
		role: "presentation",
		"aria-hidden": "true",
		className: "text-teal-700/80",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
			x: "0.6",
			y: "0.6",
			width: Math.max(0, width - 1.2),
			height: Math.max(0, height - 1.2),
			rx: "1.2",
			fill: "white",
			stroke: "currentColor",
			strokeWidth: "1.2"
		}), [
			.2,
			.3,
			.4
		].map(line)]
	});
}
/** Rolls are drawn at a common mm scale with a perforated tear-off edge. */
function ThermalIllustration({ widthMm }) {
	const width = Math.round(widthMm * .42 * 10) / 10;
	const height = 44;
	const teeth = 6;
	const step = width / teeth;
	let path = `M0 0 H${width} V${height - 4}`;
	for (let i = 0; i < teeth; i++) {
		const middle = width - (i + .5) * step;
		const end = width - (i + 1) * step;
		path += ` L${middle} ${height} L${end} ${height - 4}`;
	}
	path += " Z";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		width,
		height,
		viewBox: `0 0 ${width} ${height}`,
		role: "presentation",
		"aria-hidden": "true",
		className: "text-teal-700/80",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: path,
			fill: "white",
			stroke: "currentColor",
			strokeWidth: "1.2"
		}), [
			.2,
			.32,
			.44
		].map((fraction) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
			x1: width * .2,
			x2: width * .8,
			y1: height * fraction,
			y2: height * fraction,
			stroke: "currentColor",
			strokeWidth: "0.8",
			opacity: "0.35"
		}, fraction))]
	});
}
function CustomIllustration() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		width: "30",
		height: "44",
		viewBox: "0 0 30 44",
		role: "presentation",
		"aria-hidden": "true",
		className: "text-muted-foreground/70",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
			x: "1",
			y: "1",
			width: "28",
			height: "42",
			rx: "2",
			fill: "white",
			stroke: "currentColor",
			strokeWidth: "1.2",
			strokeDasharray: "3 3"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M10 22h10M15 17v10",
			stroke: "currentColor",
			strokeWidth: "1.2",
			strokeLinecap: "round"
		})]
	});
}
//#endregion
//#region resources/js/features/printing/settings/ProfileEditor.tsx
var SECTION_TABS = [
	{
		id: "basics",
		label: "Basics"
	},
	{
		id: "fields",
		label: "Fields"
	},
	{
		id: "messages",
		label: "Messages"
	},
	{
		id: "logo",
		label: "Logo"
	}
];
function ProfileEditor({ draft, setDraft, type, layouts, paperFormats, limits, dirty, guided, onGuidedChange, onSave, onDiscard, onOpenPreview, onBack }) {
	const [section, setSection] = (0, import_react.useState)("basics");
	const [step, setStep] = (0, import_react.useState)(0);
	const [advancedOpen, setAdvancedOpen] = (0, import_react.useState)(false);
	const sectionRefs = (0, import_react.useRef)({});
	const set = (patch) => setDraft({
		...draft,
		...patch
	});
	const toggle = (key) => setDraft({
		...draft,
		visibility: {
			...draft.visibility,
			[key]: !(draft.visibility[key] ?? true)
		}
	});
	const setText = (key, value) => setDraft({
		...draft,
		text: {
			...draft.text,
			[key]: value
		}
	});
	const availableFormats = formatsFor(type, paperFormats);
	const availableLayouts = type.layouts.map((id) => layouts[id]).filter(Boolean);
	const paperKind = draft.paper_format === "custom" ? draft.custom_height_mm !== "" ? "sheet" : "roll" : paperFormats[draft.paper_format]?.kind ?? "sheet";
	const isThermalDocument = layouts[draft.layout]?.id === "thermal" || paperKind === "roll";
	const layoutOptions = availableLayouts.filter((layout) => paperKind === "roll" ? layout.id === "thermal" : layout.id !== "thermal");
	const currentLayout = availableLayouts.find((layout) => layout.id === draft.layout);
	if (currentLayout && !layoutOptions.some((layout) => layout.id === currentLayout.id)) layoutOptions.unshift(currentLayout);
	const paperLabel = draft.paper_format === "custom" ? `Custom${draft.custom_width_mm ? ` · ${draft.custom_width_mm}${draft.custom_height_mm ? ` × ${draft.custom_height_mm}` : ""} mm` : ""}` : paperFormats[draft.paper_format]?.label ?? draft.paper_format;
	const layoutLabel = layouts[draft.layout]?.label ?? draft.layout;
	const shownFields = Object.values(draft.visibility).filter(Boolean).length;
	const changePaper = (id) => {
		const kind = id === "custom" ? draft.custom_height_mm !== "" ? "sheet" : "roll" : paperFormats[id]?.kind ?? "sheet";
		const supported = type.layouts;
		let layout = draft.layout;
		if (kind === "roll" && supported.includes("thermal")) layout = "thermal";
		if (kind === "sheet" && layout === "thermal") layout = supported.find((id) => id !== "thermal") ?? layout;
		set({
			paper_format: id,
			layout
		});
	};
	(0, import_react.useEffect)(() => {
		if (guided) setStep(0);
	}, [guided]);
	const resetRecommended = () => {
		setDraft({
			...draft,
			visibility: recommendedVisibility()
		});
		toast.success("Recommended fields restored");
	};
	const goNext = () => {
		if (step === 0 && !draft.name.trim()) {
			toast.error("Give the profile a name");
			return;
		}
		setStep((value) => Math.min(2, value + 1));
	};
	const onSectionKeyDown = (event, index) => {
		if (![
			"ArrowLeft",
			"ArrowRight",
			"Home",
			"End"
		].includes(event.key)) return;
		event.preventDefault();
		let nextIndex = index;
		if (event.key === "ArrowLeft") nextIndex = (index - 1 + SECTION_TABS.length) % SECTION_TABS.length;
		if (event.key === "ArrowRight") nextIndex = (index + 1) % SECTION_TABS.length;
		if (event.key === "Home") nextIndex = 0;
		if (event.key === "End") nextIndex = SECTION_TABS.length - 1;
		const next = SECTION_TABS[nextIndex];
		setSection(next.id);
		requestAnimationFrame(() => sectionRefs.current[next.id]?.focus());
	};
	const renderBasics = () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 sm:grid-cols-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block sm:col-span-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-medium text-muted-foreground",
						children: "Profile name"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: draft.name,
						onChange: (event) => set({ name: event.target.value }),
						placeholder: "e.g. Counter Receipt",
						autoComplete: "off",
						"aria-required": "true",
						className: "mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "sm:col-span-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaperFormatSelector, {
						formats: availableFormats,
						allFormats: paperFormats,
						value: draft.paper_format,
						onChange: changePaper
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-medium text-muted-foreground",
						children: "Layout"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						value: draft.layout,
						onChange: (event) => set({ layout: event.target.value }),
						className: "mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0",
						children: layoutOptions.map((layout) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: layout.id,
							children: layout.label
						}, layout.id))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "flex min-h-11 items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "is-default",
						type: "checkbox",
						checked: draft.is_default,
						onChange: (event) => set({ is_default: event.target.checked }),
						className: "size-4"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-sm",
						children: ["Default for ", type.label]
					})]
				}),
				draft.paper_format === "custom" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs font-medium text-muted-foreground",
						children: [
							"Width (mm, ",
							limits.min_custom_width_mm,
							"–",
							limits.max_custom_width_mm,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						value: draft.custom_width_mm,
						onChange: (event) => set({ custom_width_mm: event.target.value }),
						className: "mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-medium text-muted-foreground",
						children: "Height (mm, blank = roll)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "number",
						value: draft.custom_height_mm,
						onChange: (event) => set({ custom_height_mm: event.target.value }),
						className: "mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
					})]
				})] })
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-muted-foreground",
			children: "Paper and layout decide how the document is printed. Fields and messages decide what appears on it."
		})]
	});
	const renderFields = () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium",
					children: "Recommended fields"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: "The fields most businesses print."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "button",
					variant: "outline",
					className: "min-h-11 sm:min-h-0",
					onClick: resetRecommended,
					children: "Reset to recommended"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-3 sm:grid-cols-2",
				children: RECOMMENDED_FIELDS.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg border p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
						children: group.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-0.5",
						children: group.keys.map(([key, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldToggle, {
							label,
							checked: draft.visibility[key] ?? true,
							onChange: () => toggle(key)
						}, key))
					})]
				}, group.title))
			}),
			isThermalDocument && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: "Signatures are always hidden on a thermal receipt."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-lg border",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left",
					"aria-expanded": advancedOpen,
					onClick: () => setAdvancedOpen((value) => !value),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-sm font-medium",
						children: "Advanced fields"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-xs text-muted-foreground",
						children: "Contact details, line-item metadata and payment breakdowns."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: cn("size-4 shrink-0 transition-transform", advancedOpen && "rotate-180") })]
				}), advancedOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid gap-3 border-t p-3 sm:grid-cols-2",
					children: ADVANCED_SECTIONS.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-lg border p-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
							children: group.title
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-0.5",
							children: group.keys.map(([key, label]) => {
								const lockedByThermal = isThermalDocument && key === "show_signatures";
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldToggle, {
									label,
									checked: lockedByThermal ? false : draft.visibility[key] ?? true,
									disabled: lockedByThermal,
									onChange: () => toggle(key)
								}, key);
							})
						})]
					}, group.title))
				})]
			})
		]
	});
	const renderMessages = () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 sm:grid-cols-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-medium text-muted-foreground",
						children: "Document title"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: draft.text.document_title,
						onChange: (event) => setText("document_title", event.target.value),
						placeholder: type.label,
						className: "mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-medium text-muted-foreground",
						children: "Header message"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: draft.text.header_text,
						onChange: (event) => setText("header_text", event.target.value),
						placeholder: "e.g. Thank you for your business",
						className: "mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-medium text-muted-foreground",
						children: "Footer message"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: draft.text.footer_text,
						onChange: (event) => setText("footer_text", event.target.value),
						placeholder: "e.g. Goods once sold will not be taken back",
						className: "mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block sm:col-span-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-medium text-muted-foreground",
						children: "Terms and conditions"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						value: draft.text.terms,
						onChange: (event) => setText("terms", event.target.value),
						rows: 3,
						placeholder: "Printed beneath the notes when enabled",
						className: "mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
					})]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-muted-foreground",
			children: "Leave a field blank to use the business default. Messages print only when their field is enabled."
		})]
	});
	const renderLogo = () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 sm:grid-cols-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs font-medium text-muted-foreground",
					children: "Logo width (mm)"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "number",
					min: 5,
					max: 120,
					step: 1,
					value: draft.branding.logo_width_mm,
					onChange: (event) => setDraft({
						...draft,
						branding: {
							...draft.branding,
							logo_width_mm: event.target.value
						}
					}),
					className: "mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs font-medium text-muted-foreground",
					children: "Logo alignment"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: draft.branding.logo_align,
					onChange: (event) => setDraft({
						...draft,
						branding: {
							...draft.branding,
							logo_align: event.target.value
						}
					}),
					className: "mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "left",
							children: "Left"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "center",
							children: "Center"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "right",
							children: "Right"
						})
					]
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-muted-foreground",
			children: "The logo image is company-wide. This controls its size and position on this document."
		})]
	});
	const renderPreviewStep = () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-lg border p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium",
						children: draft.name || "Untitled profile"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-1 text-xs text-muted-foreground",
						children: [
							paperLabel,
							" · ",
							layoutLabel,
							" layout · ",
							draft.is_default ? "Default" : "Not default"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-2 text-xs text-muted-foreground",
						children: [shownFields, " fields shown."]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-lg border bg-muted/30 p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium",
						children: "Check the preview"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-xs text-muted-foreground",
						children: "The preview beside the form updates as you edit. On a phone, open it full-screen to inspect the paper."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "outline",
						className: "mt-3 min-h-11 sm:min-h-0 lg:hidden",
						onClick: onOpenPreview,
						children: "Open preview"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-muted-foreground",
				children: [
					"Creating the profile makes it available for ",
					type.label,
					". You can edit it again at any time."
				]
			})
		]
	});
	const renderSection = () => {
		if (section === "fields") return renderFields();
		if (section === "messages") return renderMessages();
		if (section === "logo") return renderLogo();
		return renderBasics();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-xl border",
		"aria-labelledby": "profile-editor-title",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-w-0 items-start gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "ghost",
						size: "icon-touch",
						className: "-ml-2 lg:hidden",
						"aria-label": "Back to profiles",
						onClick: onBack,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "size-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								id: "profile-editor-title",
								className: "font-medium",
								children: draft.id ? "Edit profile" : `New ${type.label} profile`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted-foreground",
								children: [
									type.label,
									" · ",
									draft.id ? "Changes preview live" : "Guided setup"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1 flex flex-wrap items-center gap-2",
								children: [dirty && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									role: "status",
									className: "inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-1.5 rounded-full bg-amber-500" }), " Unsaved changes"]
								}), !draft.id && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "text-xs text-teal-700 underline underline-offset-2 hover:text-teal-800 dark:text-teal-300 dark:hover:text-teal-200",
									onClick: () => {
										onGuidedChange(!guided);
										if (guided) setSection("basics");
									},
									children: guided ? "Edit all settings" : "Use guided setup"
								})]
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "p-4 sm:p-5",
				children: guided ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
						className: "mb-4 flex flex-wrap items-center gap-2 text-xs",
						"aria-label": "Profile setup steps",
						children: [
							"Basics",
							"Fields",
							"Preview"
						].map((label, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							"aria-current": index === step ? "step" : void 0,
							className: cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1", index === step ? "bg-teal-600/10 font-medium text-teal-800 dark:text-teal-200" : index < step ? "text-teal-700 dark:text-teal-300" : "text-muted-foreground"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "flex size-4 items-center justify-center rounded-full border border-current text-[10px]",
								children: index + 1
							}), label]
						}, label))
					}),
					step === 0 && renderBasics(),
					step === 1 && renderFields(),
					step === 2 && renderPreviewStep()
				] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					role: "tablist",
					"aria-label": "Profile sections",
					className: "mb-4 flex gap-1 overflow-x-auto rounded-lg border bg-muted/40 p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
					children: SECTION_TABS.map((tab, index) => {
						const active = tab.id === section;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							ref: (node) => {
								sectionRefs.current[tab.id] = node;
							},
							type: "button",
							role: "tab",
							id: `profile-section-${tab.id}`,
							"aria-selected": active,
							"aria-controls": active ? `profile-panel-${tab.id}` : void 0,
							tabIndex: active ? 0 : -1,
							onClick: () => setSection(tab.id),
							onKeyDown: (event) => onSectionKeyDown(event, index),
							className: cn("min-h-11 shrink-0 rounded-md px-3 text-sm font-medium transition-colors", active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"),
							children: tab.label
						}, tab.id);
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					role: "tabpanel",
					id: `profile-panel-${section}`,
					"aria-labelledby": `profile-section-${section}`,
					children: renderSection()
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "sticky bottom-[calc(4rem+var(--safe-bottom))] z-10 mt-2 flex flex-col gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur sm:flex-row sm:justify-end sm:px-5 md:bottom-0",
				children: guided ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					step < 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "outline",
						className: "min-h-11 sm:min-h-0 lg:hidden",
						onClick: onOpenPreview,
						children: "Preview"
					}),
					step > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "ghost",
						className: "min-h-11 sm:min-h-0",
						onClick: () => setStep((value) => Math.max(0, value - 1)),
						children: "Back"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "ghost",
						className: "min-h-11 sm:min-h-0",
						onClick: onDiscard,
						children: "Cancel"
					}),
					step < 2 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						className: "min-h-11 sm:min-h-0",
						onClick: goNext,
						children: "Next"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						className: "min-h-11 sm:min-h-0",
						onClick: onSave,
						children: "Create profile"
					})
				] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "outline",
						className: "min-h-11 sm:min-h-0 lg:hidden",
						onClick: onOpenPreview,
						children: "Preview"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						variant: "ghost",
						className: "min-h-11 sm:min-h-0",
						onClick: onDiscard,
						children: "Cancel"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "button",
						className: "min-h-11 sm:min-h-0",
						onClick: onSave,
						children: "Save profile"
					})
				] })
			})
		]
	});
}
function FieldToggle({ label, checked, disabled = false, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "flex min-h-11 items-center justify-between gap-3 text-sm",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: cn("text-muted-foreground", disabled && "opacity-60"),
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type: "checkbox",
			checked,
			disabled,
			onChange,
			className: "size-4"
		})]
	});
}
//#endregion
//#region resources/js/features/printing/settings/ProfileActionsMenu.tsx
function ProfileActionsMenu({ isDefault, onPreview, onDuplicate, onSetDefault, onDelete }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const root = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const onPointerDown = (event) => {
			if (!root.current?.contains(event.target)) setOpen(false);
		};
		const onKeyDown = (event) => {
			if (event.key === "Escape") setOpen(false);
		};
		document.addEventListener("pointerdown", onPointerDown);
		document.addEventListener("keydown", onKeyDown);
		return () => {
			document.removeEventListener("pointerdown", onPointerDown);
			document.removeEventListener("keydown", onKeyDown);
		};
	}, [open]);
	const run = (action) => {
		setOpen(false);
		action();
	};
	const itemClass = "flex min-h-11 w-full items-center gap-2 rounded-md px-2.5 text-left text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: root,
		className: "relative",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			type: "button",
			variant: "ghost",
			size: "icon-touch",
			className: "sm:size-8",
			"aria-label": "Profile actions",
			"aria-haspopup": "menu",
			"aria-expanded": open,
			onClick: () => setOpen((value) => !value),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, { className: "size-4" })
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			role: "menu",
			className: "absolute right-0 top-full z-30 mt-1 w-48 rounded-lg border bg-popover p-1 shadow-lg",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					role: "menuitem",
					className: itemClass,
					onClick: () => run(onPreview),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "size-4 text-muted-foreground" }), " Preview"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					role: "menuitem",
					className: itemClass,
					onClick: () => run(onDuplicate),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "size-4 text-muted-foreground" }), " Duplicate"]
				}),
				!isDefault && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					role: "menuitem",
					className: itemClass,
					onClick: () => run(onSetDefault),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-4 text-muted-foreground" }), " Set as default"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "my-1 h-px bg-border" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					role: "menuitem",
					className: `${itemClass} text-destructive hover:bg-destructive/10`,
					onClick: () => run(onDelete),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-4" }), " Delete"]
				})
			]
		})]
	});
}
//#endregion
//#region resources/js/features/printing/settings/ProfileList.tsx
function ProfileList({ type, profiles, layouts, paperFormats, onNew, onEdit, onPreview, onDuplicate, onSetDefault, onDelete }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-xl border",
		"aria-labelledby": "profile-list-title",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex items-center justify-between gap-3 border-b px-4 py-3",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
					id: "profile-list-title",
					className: "font-medium",
					children: [type.label, " profiles"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted-foreground",
					children: [
						profiles.length,
						" profile",
						profiles.length === 1 ? "" : "s",
						" ·",
						" ",
						paperFormats[type.defaultFormat]?.label ?? type.defaultFormat,
						" fallback"
					]
				})]
			})
		}), profiles.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col items-center gap-3 px-4 py-10 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex size-11 items-center justify-center rounded-full bg-teal-600/10",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "size-5 text-teal-700 dark:text-teal-300" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm font-medium",
					children: [
						"No profiles for ",
						type.label,
						" yet"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 max-w-sm text-xs text-muted-foreground",
					children: [
						"Printing falls back to ",
						paperFormats[type.defaultFormat]?.label ?? type.defaultFormat,
						" with every field shown."
					]
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "outline",
					className: "min-h-11 sm:min-h-0",
					onClick: onNew,
					children: "Create the first profile"
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "divide-y",
			children: profiles.map((profile) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start gap-3 px-4 py-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate font-medium",
								children: profile.name
							}), profile.is_default && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 rounded-full bg-teal-600/10 px-2 py-0.5 text-[10px] font-medium text-teal-700 dark:text-teal-300",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "size-2.5 fill-current" }), " Default"]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-0.5 text-xs text-muted-foreground",
							children: [
								paperFormats[profile.paper_format]?.label ?? profile.paper_format,
								profile.paper_format === "custom" && profile.custom_width_mm ? ` · ${profile.custom_width_mm}${profile.custom_height_mm ? ` × ${profile.custom_height_mm}` : ""} mm` : "",
								" · ",
								layouts[profile.layout]?.label ?? profile.layout,
								" layout"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-0.5 text-[11px] text-muted-foreground",
							children: hiddenFieldsSummary(profile)
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						size: "sm",
						className: "min-h-11 sm:min-h-0",
						onClick: () => onEdit(profile),
						children: "Edit"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileActionsMenu, {
						isDefault: Boolean(profile.is_default),
						onPreview: () => onPreview(profile),
						onDuplicate: () => onDuplicate(profile),
						onSetDefault: () => onSetDefault(profile),
						onDelete: () => onDelete(profile)
					})]
				})]
			}, profile.id))
		})]
	});
}
//#endregion
//#region resources/js/Pages/Company/Settings/Printing.tsx
function PrintSettingsPage() {
	const { props } = usePage();
	const { documentTypes = {}, documentGroups = {}, layouts = {}, paperFormats = {}, profiles = {}, branding = {}, limits = {} } = props;
	const [activeType, setActiveType] = (0, import_react.useState)("sale-invoice");
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [guided, setGuided] = (0, import_react.useState)(false);
	const [preview, setPreview] = (0, import_react.useState)(null);
	const [previewReal, setPreviewReal] = (0, import_react.useState)(false);
	const [previewProfileId, setPreviewProfileId] = (0, import_react.useState)(null);
	const [previewLoading, setPreviewLoading] = (0, import_react.useState)(false);
	const [previewOpen, setPreviewOpen] = (0, import_react.useState)(false);
	const [brandingOpen, setBrandingOpen] = (0, import_react.useState)(false);
	const previewTimer = (0, import_react.useRef)(null);
	const previewSeq = (0, import_react.useRef)(0);
	const [savedSnapshot, setSavedSnapshot] = (0, import_react.useState)(null);
	const [discardPrompt, setDiscardPrompt] = (0, import_react.useState)(0);
	const pendingDiscard = (0, import_react.useRef)(null);
	const [deleteTarget, setDeleteTarget] = (0, import_react.useState)(null);
	const types = (0, import_react.useMemo)(() => Object.values(documentGroups).flatMap((group) => group), [documentGroups]);
	const type = documentTypes[activeType] ?? types[0];
	const typeProfiles = profiles[activeType] ?? [];
	const dirty = editing !== null && savedSnapshot !== null && JSON.stringify(payload(editing)) !== savedSnapshot;
	const dirtyRef = (0, import_react.useRef)(dirty);
	dirtyRef.current = dirty;
	(0, import_react.useEffect)(() => {
		if (!dirty) return;
		const onBeforeUnload = (e) => {
			e.preventDefault();
			e.returnValue = "";
		};
		window.addEventListener("beforeunload", onBeforeUnload);
		return () => window.removeEventListener("beforeunload", onBeforeUnload);
	}, [dirty]);
	(0, import_react.useEffect)(() => {
		return router3.on("before", (event) => {
			if (!dirtyRef.current) return;
			if (String(event.detail.visit.method ?? "get").toLowerCase() !== "get") return;
			if (!window.confirm("Discard unsaved print-profile changes?")) event.preventDefault();
		});
	}, []);
	/** Run an action that would discard unsaved edits, confirming first. */
	const guardDirty = (action) => {
		if (dirtyRef.current) {
			pendingDiscard.current = action;
			setDiscardPrompt((n) => n + 1);
			return false;
		}
		action();
		return true;
	};
	const cancelDiscard = () => {
		pendingDiscard.current = null;
		setDiscardPrompt(0);
	};
	const confirmDiscard = () => {
		const action = pendingDiscard.current;
		pendingDiscard.current = null;
		setDiscardPrompt(0);
		action?.();
	};
	const closeEditor = () => {
		setEditing(null);
		setSavedSnapshot(null);
		setGuided(false);
		loadPreview(activeType, null, previewReal, previewProfileId);
	};
	const openEditor = (draft, guidedSetup = false) => {
		setEditing(draft);
		setSavedSnapshot(JSON.stringify(payload(draft)));
		setGuided(guidedSetup);
		setPreviewProfileId(draft.id);
		loadPreview(draft.document_type, draft, previewReal, draft.id);
	};
	const loadPreview = (0, import_react.useCallback)(async (documentType, draft, real, profileId = null) => {
		const seq = ++previewSeq.current;
		setPreviewLoading(true);
		const params = new URLSearchParams();
		if (real) params.set("real", "1");
		const chosen = profileId ?? draft?.id ?? null;
		if (chosen) params.set("profile_id", String(chosen));
		if (draft) {
			const body = payload(draft);
			flattenIntoParams(body.config, "config", params);
			params.set("layout", body.layout);
			params.set("paper_format", body.paper_format);
			if (body.custom_width_mm !== null) params.set("custom_width_mm", String(body.custom_width_mm));
			if (body.custom_height_mm !== null) params.set("custom_height_mm", String(body.custom_height_mm));
		}
		try {
			const response = await fetch(`/company/settings/printing/preview/${documentType}?${params}`, { headers: {
				Accept: "application/json",
				"X-Requested-With": "XMLHttpRequest"
			} });
			if (!response.ok) throw new Error(`preview failed: ${response.status}`);
			const body = await response.json();
			if (seq !== previewSeq.current) return;
			const realAvailable = body.transaction != null;
			const realRecord = body.transaction ? {
				...body.transaction.data ?? {},
				label: body.transaction.label
			} : null;
			setPreview({
				document: body.document,
				sample: realRecord ?? body.sample ?? {},
				real: real && realAvailable,
				realAvailable,
				realLabel: body.transaction?.label
			});
		} catch {
			if (seq === previewSeq.current) toast.error("Could not render the preview");
		} finally {
			if (seq === previewSeq.current) setPreviewLoading(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		loadPreview(activeType, editing, previewReal, previewProfileId);
	}, [activeType]);
	const refreshPreview = (0, import_react.useCallback)((documentType, draft, real) => {
		if (previewTimer.current !== null) window.clearTimeout(previewTimer.current);
		previewTimer.current = window.setTimeout(() => loadPreview(documentType, draft, real), 350);
	}, [loadPreview]);
	(0, import_react.useEffect)(() => () => {
		if (previewTimer.current !== null) window.clearTimeout(previewTimer.current);
	}, []);
	const reloadPreview = () => {
		const documentType = editing?.document_type ?? activeType;
		const draft = editing;
		const profileId = editing ? editing.id : previewProfileId;
		loadPreview(documentType, draft, previewReal, profileId);
	};
	const changeType = (id) => {
		setActiveType(id);
		setEditing(null);
		setSavedSnapshot(null);
		setGuided(false);
		setPreviewOpen(false);
		setPreview(null);
	};
	const selectType = (id) => {
		if (id === activeType) return true;
		return guardDirty(() => changeType(id));
	};
	const openNewProfile = () => {
		guardDirty(() => openEditor(draftFor(type), true));
	};
	const changeReal = (real) => {
		setPreviewReal(real);
		const documentType = editing?.document_type ?? activeType;
		const draft = editing;
		const profileId = editing ? editing.id : previewProfileId;
		loadPreview(documentType, draft, real, profileId);
	};
	const changeProfile = (id) => {
		setPreviewProfileId(id);
		loadPreview(activeType, null, previewReal, id);
	};
	const previewProfile = (profile) => {
		setPreviewProfileId(profile.id);
		setPreviewReal(false);
		loadPreview(activeType, null, false, profile.id);
		if (typeof window !== "undefined" && !window.matchMedia("(min-width: 1024px)").matches) setPreviewOpen(true);
	};
	const openPreviewSheet = () => {
		const documentType = editing?.document_type ?? activeType;
		const draft = editing;
		const profileId = editing ? editing.id : previewProfileId;
		loadPreview(documentType, draft, previewReal, profileId);
		setPreviewOpen(true);
	};
	const save = (draft) => {
		if (!draft.name.trim()) {
			toast.error("Give the profile a name");
			return;
		}
		const body = payload(draft);
		const url = draft.id ? `/company/settings/printing/profiles/${draft.id}` : "/company/settings/printing/profiles";
		router3[draft.id ? "put" : "post"](url, body, {
			preserveScroll: true,
			onSuccess: () => {
				toast.success(draft.id ? "Profile updated" : "Profile created");
				setEditing(null);
				setSavedSnapshot(null);
				setGuided(false);
				loadPreview(activeType, null, previewReal, previewProfileId);
			},
			onError: (errors) => {
				const first = Object.values(errors)[0];
				toast.error(typeof first === "string" ? first : "The profile could not be saved");
			}
		});
	};
	const remove = (profile) => {
		setDeleteTarget(profile);
	};
	const duplicate = (profile) => {
		router3.post(`/company/settings/printing/profiles/${profile.id}/duplicate`, {}, {
			preserveScroll: true,
			onSuccess: () => toast.success("Profile duplicated")
		});
	};
	const makeDefault = (profile) => {
		router3.post(`/company/settings/printing/profiles/${profile.id}/default`, {}, {
			preserveScroll: true,
			onSuccess: () => {
				setPreviewProfileId(profile.id);
				loadPreview(activeType, null, previewReal, profile.id);
			}
		});
	};
	const previewItems = (0, import_react.useMemo)(() => printItemsFor(preview?.document.document_type ?? "", preview?.sample.items ?? []), [preview]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto max-w-7xl space-y-5 p-4 pb-24 sm:p-6 sm:pb-24 md:pb-8 lg:p-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600/20 to-teal-600/5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, { className: "size-5 text-teal-600" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xl font-semibold tracking-tight",
						children: "Printing & Documents"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 max-w-2xl text-sm text-muted-foreground",
						children: "Profiles control how each document type prints. Pick a type, then create or edit its paper, fields and messages."
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							className: "min-h-11 sm:min-h-0",
							onClick: openNewProfile,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), " New profile"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							className: "min-h-11 sm:min-h-0",
							onClick: () => setBrandingOpen(true),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "size-4" }), " Business branding"]
						}),
						!editing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							className: "min-h-11 sm:min-h-0 lg:hidden",
							onClick: openPreviewSheet,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "size-4" }), " Preview"]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "sticky top-0 z-20 -mx-4 border-b bg-background/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentTypeTabs, {
					types,
					profiles,
					activeType,
					onSelect: selectType
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				id: "printing-workspace",
				role: "tabpanel",
				"aria-labelledby": `doc-type-${activeType}`,
				className: "grid gap-6 lg:grid-cols-2 lg:items-start xl:grid-cols-[minmax(0,560px)_minmax(0,1fr)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "min-w-0",
					children: editing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileEditor, {
						draft: editing,
						setDraft: (next) => {
							setEditing(next);
							refreshPreview(next.document_type, next, previewReal);
						},
						type,
						layouts,
						paperFormats,
						limits,
						dirty,
						guided,
						onGuidedChange: setGuided,
						onSave: () => save(editing),
						onDiscard: () => guardDirty(closeEditor),
						onOpenPreview: openPreviewSheet,
						onBack: () => guardDirty(closeEditor)
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProfileList, {
						type,
						profiles: typeProfiles,
						layouts,
						paperFormats,
						onNew: () => openEditor(draftFor(type), true),
						onEdit: (profile) => openEditor(draftFor(type, profile)),
						onPreview: previewProfile,
						onDuplicate: duplicate,
						onSetDefault: makeDefault,
						onDelete: remove
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden min-w-0 lg:sticky lg:top-24 lg:block",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewPanel, {
						preview,
						items: previewItems,
						previewLoading,
						previewReal,
						previewProfileId,
						profiles: typeProfiles,
						editingName: editing?.name ?? null,
						activeTypeLabel: type?.label ?? "documents",
						onRealChange: changeReal,
						onProfileChange: changeProfile
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewSheet, {
				open: previewOpen,
				onOpenChange: setPreviewOpen,
				preview,
				items: previewItems,
				previewLoading,
				previewReal,
				previewProfileId,
				profiles: typeProfiles,
				editingName: editing?.name ?? null,
				activeTypeLabel: type?.label ?? "documents",
				onRealChange: changeReal,
				onProfileChange: changeProfile
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandingDialog, {
				open: brandingOpen,
				onOpenChange: setBrandingOpen,
				branding,
				onSaved: reloadPreview
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: discardPrompt > 0,
				onOpenChange: (value) => {
					if (!value) cancelDiscard();
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
						className: "text-base",
						children: "Discard unsaved changes?"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
						className: "text-xs",
						children: "The profile you were editing has changes that have not been saved."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							className: "min-h-11 sm:min-h-0",
							onClick: cancelDiscard,
							children: "Keep editing"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "destructive",
							className: "min-h-11 sm:min-h-0",
							onClick: confirmDiscard,
							children: "Discard changes"
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: deleteTarget !== null,
				title: deleteTarget ? `Delete “${deleteTarget.name}”?` : "Delete profile?",
				description: "Documents already printed keep their look; this profile stops being available for new prints.",
				confirmLabel: "Delete profile",
				onCancel: () => setDeleteTarget(null),
				onConfirm: () => {
					const target = deleteTarget;
					setDeleteTarget(null);
					if (!target) return;
					router3.delete(`/company/settings/printing/profiles/${target.id}`, {
						preserveScroll: true,
						onSuccess: () => {
							setPreviewProfileId(null);
							loadPreview(activeType, null, previewReal, null);
						}
					});
				}
			})
		]
	});
}
//#endregion
export { PrintSettingsPage as default };
