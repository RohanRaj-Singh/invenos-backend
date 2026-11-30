# Invenos — Mobile Dependency & Compatibility Assessment

**Status:** Audit only. **Nothing installed.** Versions read from `node_modules/*/package.json` and `composer.json`.

---

## 1. Verified installed versions

| Package | Declared | Installed | Note |
| --- | --- | --- | --- |
| PHP | `^8.3` | 8.3+ | `composer.json` |
| Laravel | `^13.8` | **13.22.0** | `php artisan --version` |
| Inertia (server) | `^2.0` | 2.x | `inertiajs/inertia-laravel` |
| `@inertiajs/react` | `^2.0` | **2.3.27** | |
| React / React DOM | `^18.2.0` | **18.3.1** | |
| Vite | `^8.0.0` | **8.1.5** | very new major |
| `laravel-vite-plugin` | `^3.1` | **3.1.3** | |
| TypeScript | `^5.0.2` | **5.9.3** | |
| Tailwind CSS | `^3.2.1` | **3.4.19** | v3 (config-file based) |
| `@tailwindcss/vite` | `^4.0.0` | **4.3.3** | **v4 plugin present alongside Tailwind v3** |
| `postcss.config.js` | — | `tailwindcss` + `autoprefixer` | resolves to Tailwind **3** |
| `@base-ui/react` | `^1.6.0` | 1.6.x | primitives behind `dialog`, `sheet`, `checkbox`, `button`, `input` |
| Radix | `dialog 1.1.x`, `label 2.1.x`, `slot 1.3.x` | present | **overlaps Base UI** |
| `recharts` | `^3.11.3` | 3.11.3 | added during the dashboard redesign |
| `react-is` | `^18.3.1` | 18.3.1 | required peer for recharts |
| Vaul | — | **not installed** | |
| `vite-plugin-pwa` / Workbox | — | **not installed** | |
| Capacitor | — | **not installed** | |

### 1.1 Toolchain inconsistency worth recording (pre-existing)

`tailwindcss@3.4.19` with `postcss.config.js` using the v3 `tailwindcss` plugin, while `@tailwindcss/vite@4.3.3` is also a devDependency. `@tailwindcss/vite` is currently **not referenced** by `vite.config.js`. This is inert but will confuse any future Tailwind v4 migration.

**This matters for us because:** the safe-area utilities we need (`env(safe-area-inset-bottom)`) are trivial in either Tailwind major. Do not couple the mobile work to a Tailwind upgrade.

---

## 2. Candidate evaluation

### 2.1 Vaul (drawer / bottom sheet) — **NOT REQUIRED**

`components/ui/sheet.tsx` already exports `SheetContent` with `side="bottom"`:

```
data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto
data-[side=bottom]:border-t …translate-y-[2.5rem] animations
```

It is built on `@base-ui/react/dialog`, already used by `BottomNav`'s "More" menu, and it is focus-trapped and animated.

**Decision:** build `MobileBottomSheet` as a thin wrapper over the existing `Sheet` with drag-handle and safe-area padding. Vaul would be a second drawer implementation for zero new capability.

**Risk of adding Vaul:** two dialog/drawer stacks, duplicated overlay/scroll-lock logic, +1 dependency, and a conflict with Base UI's focus management.

### 2.2 Radix UI — **already partly redundant**

`@radix-ui/react-dialog`, `react-label`, `react-slot` are installed *and* `@base-ui/react` provides the same primitives. The shadcn config (`components.json`) declares `"style": "base-nova"`, i.e. the **Base UI** variant. Radix is legacy residue.

**Decision:** do not add more Radix. Do not remove it in the mobile milestone either — unrelated churn. Note it in the decisions register.

### 2.3 Animation libraries — **none needed**

`tw-animate-css` is present and Tailwind's `animate-in`/`fade-in`/`zoom-in` utilities are already used by `dialog.tsx` and `sheet.tsx`. `framer-motion`/`motion` are **not** installed and are not needed: the only mobile animation requirements are sheet slide-up/down, which `Sheet` already provides via `data-starting-style`/`data-ending-style`.

### 2.4 PWA — `vite-plugin-pwa` + Workbox

**Compatible?** `vite-plugin-pwa` supports Vite 3–6. **Installed Vite is 8.1.5.** This is a version-major gap and the plugin's peer range is likely to exclude Vite 8.

**Decision: do not adopt `vite-plugin-pwa` at this time.**
- The manifest is a static file — add `public/manifest.webmanifest` + icons + `<link rel="manifest">` manually. Zero dependencies.
- A service worker is only required for offline use, which is **M4** and not yet justified: the app is server-rendered Inertia; every screen needs the network. Offline support would require a real caching strategy for dynamic HTML, and caching ERP data on a shared shop tablet is a **data-leak risk**.
- If push notifications or genuine offline later justify Workbox, revisit *after* confirming Vite 8 support (or install it standalone rather than as a Vite plugin).

**Recommended M4 scope instead:** manifest + icons + `apple-mobile-web-app-*` meta + `theme-color`, so the app is installable to the home screen and launches standalone. No service worker.

### 2.5 Capacitor

**Compatible in principle:** Capacitor 6/7 targets modern WebViews and is framework-agnostic; React 18 + Vite are supported. It wraps the **built** assets, so Vite 8 output is fine as long as `capacitor.config` points `webDir` at `public/build` output.

**But three blocking considerations for Invenos specifically:**

1. **This is a Laravel server-rendered app.** Inertia returns HTML + JSON per request. A Capacitor app loading `server.url` is just a WebView wrapper around the hosted site — it does not need Capacitor for that. Bundling assets locally is not possible without a static export, which Inertia/Laravel do not provide.
2. **Authentication and cookies.** Capacitor WebViews have their own cookie jar; session persistence, CSRF and the Sanctum cookie flow must be verified per platform. This is the highest-risk item and is **[unverified]**.
3. **File downloads / PDF.** `window.open('/sales/{id}/pdf')` and `blob:` URLs behave differently in WKWebView (no download UI). Native PDF viewing requires `@capacitor/filesystem` + a viewer plugin.

**Decision:** Capacitor is **deferred to M5** and should only be adopted if there is a validated requirement for native features the web cannot provide (camera barcode scanning is the strongest candidate). *A PWA covers install-to-home-screen without any of these risks.*

**If adopted, minimum plugin set:** `@capacitor/core`, `@capacitor/android`, `@capacitor/ios`, `@capacitor/filesystem`, `@capacitor/share`, `@capacitor/app` (back-button), plus a barcode plugin (`@capacitor-mlkit/barcode-scanning` — Android/iOS only, no web fallback).

### 2.6 Barcode scanning

| Approach | Verdict |
| --- | --- |
| `BarcodeDetector` Web API | Chrome Android only; **not** iOS Safari. Insufficient alone. |
| `zxing-js`/`html5-qrcode` over `getUserMedia` | Works in both mobile browsers **over HTTPS only**. Requires camera permission per session. |
| Native plugin via Capacitor | Best quality, but ties the feature to M5. |

**Decision:** defer. Requirements: HTTPS (also required for Web Share, which we already depend on).

---

## 3. Compatibility conclusions

| Capability | Requires | Status |
| --- | --- | --- |
| Safe-area insets | `viewport-fit=cover` + `env()` utilities | **Ready to implement, no dependency** |
| Dynamic viewport height | `dvh`/`svh` CSS units | **Ready, no dependency** |
| Bottom sheets | existing `Sheet` | **Ready** |
| Pull-to-refresh | custom (no lib needed) | Ready |
| Installable PWA | manifest + icons + meta | **Ready, no dependency** |
| Offline caching | Workbox | **Blocked** on Vite 8 support + data-risk decision |
| Native shell | Capacitor | **Deferred**, cookie/auth risk unverified |
| Barcode scan | native plugin or `getUserMedia` | **Deferred**, HTTPS prerequisite |
| Web Share / PDF share | already implemented | **Works over HTTPS only** |

Existing hard constraint discovered earlier and still true: `lib/share-invoice.ts` requires `window.isSecureContext`. On a plain-HTTP LAN deployment (typical for a shop POS), sharing always degrades to download+WhatsApp.

---

## 4. Recommendations summary

**Add (small, justified):** none at this stage. Everything in M1–M3 is achievable with installed packages.

**Add at M4 (optional):** icons + manifest only (no package).

**Do not add now:** Vaul, framer-motion, `vite-plugin-pwa`, Workbox, any new Radix package.

**Defer:** Capacitor and barcode scanning until a validated requirement exists.

**Do not touch in this milestone:** the Tailwind v3/v4 dual setup, the Radix/Base UI overlap, the Vite 8 upgrade path.
