import '../css/app.css';
import './bootstrap';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import AppLayout from './layouts/AppLayout';
import WorkspaceLayout from './layouts/WorkspaceLayout';
import { isPrintPage } from './layouts/print-pages';
import { AuthProvider } from '@/features/auth/AuthContext';
import { configureFormatting } from '@/lib/format';
import { initializeTheme } from './lib/theme';

const appName = import.meta.env.VITE_APP_NAME || 'Invenos';

// Every layout (company shell, workspace, print pages) shares one theme.
initializeTheme();

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.tsx`,
            import.meta.glob('./Pages/**/*.tsx'),
        ).then((page: any) => {
            if (isPrintPage(name)) {
                page.default.layout = (page: any) => page;
                return page;
            }

            // One shell for everything outside the company ERP. Platform
            // administration is a section of the workspace, not a second app.
            const isWorkspace =
                name.startsWith('Workspace/') ||
                name.startsWith('Organization/') ||
                name.startsWith('Platform/') ||
                name.startsWith('settings/') ||
                name.startsWith('utilities/');

            if (isWorkspace) {
                page.default.layout = page.default.layout || ((page: any) => <WorkspaceLayout>{page}</WorkspaceLayout>);
            } else {
                page.default.layout = page.default.layout || ((page: any) => <AppLayout>{page}</AppLayout>);
            }

            return page;
        }),
    setup({ el, App, props }) {
        configureFormatting((props as any).initialPage?.props?.settings);
        const root = createRoot(el);
        root.render(
            <AuthProvider>
                <App {...props} />
                <Toaster richColors position="top-right" />
            </AuthProvider>
        );
    },
    progress: { color: 'var(--primary)', showSpinner: false, delay: 0 },
});

// Installability needs a registered service worker with a fetch handler.
// Production only: in dev it would interfere with Vite's module reloading.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
            // Installation is progressive; a failed registration must never
            // break the application.
        });
    });
}
