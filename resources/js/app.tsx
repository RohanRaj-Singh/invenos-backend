import '../css/app.css';
import './bootstrap';

import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import AppLayout from './layouts/AppLayout';
import WorkspaceLayout from './layouts/WorkspaceLayout';
import PlatformLayout from './layouts/PlatformLayout';
import { AuthProvider } from '@/features/auth/AuthContext';

const appName = import.meta.env.VITE_APP_NAME || 'Invenos';

// Print documents render without the app shell; the shell's overflow clips
// everything below the first viewport when the browser paginates.
const PRINT_PAGES = new Set([
    'sales/SalePrint',
    'purchases/PurchasePrint',
    'payments/PaymentPrint',
    'reports/StockPrint',
    'returns/SaleReturnPrint',
    'returns/PurchaseReturnPrint',
    'expenses/ExpensePrint',
]);

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) =>
        resolvePageComponent(
            `./Pages/${name}.tsx`,
            import.meta.glob('./Pages/**/*.tsx'),
        ).then((page: any) => {
            if (PRINT_PAGES.has(name)) {
                page.default.layout = (page: any) => page;
                return page;
            }

            const isWorkspace =
                name === 'Workspace/Index' ||
                name.startsWith('Organization/');
            const isPlatform =
                name.startsWith('Platform/') ||
                name.startsWith('settings/') ||
                name.startsWith('utilities/');

            if (isWorkspace) {
                page.default.layout = page.default.layout || ((page: any) => <WorkspaceLayout>{page}</WorkspaceLayout>);
            } else if (isPlatform) {
                page.default.layout = page.default.layout || ((page: any) => <PlatformLayout>{page}</PlatformLayout>);
            } else {
                page.default.layout = page.default.layout || ((page: any) => <AppLayout>{page}</AppLayout>);
            }

            return page;
        }),
    setup({ el, App, props }) {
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
