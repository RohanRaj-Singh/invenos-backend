<?php

use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\BackupController;
use App\Http\Controllers\BrandingController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CompanyManagementController;
use App\Http\Controllers\CompanyProductImportController;
use App\Http\Controllers\CompanySettingsController;
use App\Http\Controllers\CompanySwitchController;
use App\Http\Controllers\CompanyEmployeeController;
use App\Http\Controllers\EmployeeCapabilityController;
use App\Http\Controllers\CommissionController;
use App\Http\Controllers\CommissionRuleController;
use App\Http\Controllers\CommissionSettingsController;
use App\Http\Controllers\GlobalCompanyController;
use App\Http\Controllers\GlobalUserController;
use App\Http\Controllers\PlatformAdminController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\OrganizationAuditController;
use App\Http\Controllers\OrganizationCatalogController;
use App\Http\Controllers\OrganizationController;
use App\Http\Controllers\OrganizationMemberController;
use App\Http\Controllers\OrganizationSwitchController;
use App\Http\Controllers\PlatformOrganizationController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DocumentPdfController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ProductExportController;
use App\Http\Controllers\ProductImportController;
use App\Http\Controllers\ProductionController;
use App\Http\Controllers\PrintSettingsController;
use App\Http\Controllers\PurchaseController;
use App\Http\Controllers\PurchaseReturnController;
use App\Http\Controllers\RecycleBinController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ReportShareController;
use App\Http\Controllers\ReturnWorkflowController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\SaleReturnController;
use App\Http\Controllers\SettingsController;
use App\Http\Controllers\SetupController;
use App\Http\Controllers\Stitching\DashboardController as StitchingDashboardController;
use App\Http\Controllers\Stitching\GarmentTypeController as StitchingGarmentTypeController;
use App\Http\Controllers\Stitching\MeasurementProfileController as StitchingMeasurementProfileController;
use App\Http\Controllers\Stitching\OrderController as StitchingOrderController;
use App\Http\Controllers\Stitching\StitchingPrintController;
use App\Http\Controllers\Stitching\StitchingReportController;
use App\Http\Controllers\Stitching\StitchingSettingsController;
use App\Http\Controllers\SystemHealthController;
use App\Http\Controllers\TransferController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\UserAdministrationController;
use App\Http\Controllers\WarehouseController;
use App\Http\Controllers\WorkspaceController;
use App\Models\PurchaseBill;
use App\Models\Sale;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// First-run setup is public but only works while the installation has no users.
Route::get('/setup', [SetupController::class, 'show'])->name('setup');
Route::post('/setup', [SetupController::class, 'store'])->middleware('throttle:10,1');

Route::middleware('auth')->group(function () {
    Route::get('/workspace', [WorkspaceController::class, 'index'])->name('workspace.index');
    Route::post('/workspace/organization', [WorkspaceController::class, 'storeOrganization'])
        ->name('workspace.organization.store');
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
    Route::get('/no-company', fn () => Inertia::render('Company/NoCompany'))->name('company.no-company');
    Route::post('/company/switch', [CompanySwitchController::class, 'store'])->name('company.switch');

    // Organization administration is deliberately outside company.required.
    Route::get('/organization/select', [OrganizationSwitchController::class, 'select'])->name('organization.select');
    Route::post('/organization/switch', [OrganizationSwitchController::class, 'store'])->name('organization.switch');

    // Backward-compatible entry point for the old settings location.
    Route::get('/settings/companies', fn () => redirect()->route('workspace.index'))
        ->name('settings.companies.redirect');
});

Route::middleware(['auth', 'organization.required', 'organization.admin'])
    ->prefix('organization')
    ->group(function () {
        Route::get('/', [OrganizationController::class, 'index'])
            ->middleware('organization.permission:organization.view')
            ->name('organization.index');
        Route::put('/', [OrganizationController::class, 'update'])
            ->middleware('organization.permission:organization.update')
            ->name('organization.update');
        Route::get('/audit', [OrganizationAuditController::class, 'index'])
            ->middleware('organization.permission:organization.audit.view')
            ->name('organization.audit');
        Route::get('/members', [OrganizationMemberController::class, 'index'])
            ->middleware('organization.permission:organization.members.view')
            ->name('organization.members.index');
        Route::get('/members/create', [OrganizationMemberController::class, 'create'])
            ->middleware('organization.permission:organization.members.manage')
            ->name('organization.members.create');
        Route::post('/members', [OrganizationMemberController::class, 'store'])
            ->middleware('organization.permission:organization.members.manage')
            ->name('organization.members.store');
        Route::put('/members/{user}', [OrganizationMemberController::class, 'update'])
            ->middleware('organization.permission:organization.members.manage')
            ->name('organization.members.update');
        Route::post('/owner', [OrganizationMemberController::class, 'transferOwner'])
            ->middleware('organization.permission:organization.ownership.transfer')
            ->name('organization.owner.transfer');
        Route::get('/companies', [CompanyManagementController::class, 'index'])
            ->middleware('organization.permission:organization.companies.view')
            ->name('organization.companies.index');
        Route::post('/companies', [CompanyManagementController::class, 'store'])
            ->middleware('organization.permission:organization.companies.create')
            ->name('organization.companies.store');
        Route::put('/companies/{company}', [CompanyManagementController::class, 'update'])
            ->middleware('organization.permission:organization.companies.update')
            ->name('organization.companies.update');
        Route::post('/companies/{company}/members', [CompanyManagementController::class, 'syncMembers'])
            ->middleware('organization.permission:organization.companies.members.manage')
            ->name('organization.companies.members');
    });

Route::middleware(['auth', 'organization.required', 'organization.permission:organization.catalog.manage'])
    ->prefix('workspace/catalog')
    ->name('workspace.catalog.')
    ->group(function () {
        Route::get('/', fn () => redirect()->route('workspace.catalog.products.index'))->name('index');
        Route::get('/products', [OrganizationCatalogController::class, 'index'])->name('products.index');
        Route::get('/products/create', [OrganizationCatalogController::class, 'create'])->name('products.create');
        Route::post('/products', [OrganizationCatalogController::class, 'store'])->name('products.store');
        Route::get('/products/generate-sku', [OrganizationCatalogController::class, 'generateSku'])->name('products.generate-sku');
        Route::get('/products/{product}', [OrganizationCatalogController::class, 'show'])->name('products.show');
        Route::get('/products/{product}/edit', [OrganizationCatalogController::class, 'edit'])->name('products.edit');
        Route::put('/products/{product}', [OrganizationCatalogController::class, 'update'])->name('products.update');
        Route::post('/products/{product}/archive', [OrganizationCatalogController::class, 'archive'])->name('products.archive');
        Route::post('/products/{product}/unarchive', [OrganizationCatalogController::class, 'unarchive'])->name('products.unarchive');
        Route::delete('/products/{product}', [OrganizationCatalogController::class, 'destroy'])->name('products.destroy');
    });

Route::middleware(['auth', 'can:platform.organizations.provision'])
    ->prefix('platform')
    ->group(function () {
        Route::get('/organizations', [PlatformOrganizationController::class, 'index'])->name('platform.organizations.index');
        Route::post('/organizations', [PlatformOrganizationController::class, 'store'])->name('platform.organizations.store');
    });

Route::middleware(['auth'])->get('/inventory/product-units', [ProductController::class, 'productUnits'])
    ->name('inventory.product-units');

Route::middleware(['auth'])
    ->name('categories.')
    ->group(function () {
        Route::get('/categories', [CategoryController::class, 'index'])->name('index');
        Route::post('/categories', [CategoryController::class, 'store'])->middleware('can:catalog.manage')->name('store');
        Route::put('/categories/{id}', [CategoryController::class, 'update'])->middleware('can:catalog.manage')->name('update');
    });

Route::middleware(['auth', 'company.required'])->group(function () {

    Route::get('/', [DashboardController::class, 'index'])
        ->middleware('company.permission:dashboard,view')
        ->name('dashboard');
    Route::get('/api/dashboard/metrics', [DashboardController::class, 'metrics'])
        ->middleware('company.permission:dashboard,view')
        ->name('api.dashboard.metrics');

    Route::get('/company/utilities', fn () => Inertia::render('Company/Utilities'))
        ->name('company.utilities');

    Route::get('/company/settings', [CompanySettingsController::class, 'index'])
        ->name('company.settings');

    Route::get('/company/settings/employees', [CompanySettingsController::class, 'employees'])
        ->middleware('company.permission:employees,manage')
        ->name('company.settings.employees');

    Route::get('/company/settings/commissions', [CompanySettingsController::class, 'commissions'])
        ->middleware('company.permission:commissions,manage')
        ->name('company.settings.commissions');

    // The print workspace: profiles, paper sizes and what each document shows.
    Route::get('/company/settings/printing', [PrintSettingsController::class, 'index'])
        ->middleware('company.permission:settings,view')
        ->name('company.settings.printing');
    Route::get('/company/settings/printing/preview/{documentType}', [PrintSettingsController::class, 'preview'])
        ->middleware('company.permission:settings,view')
        ->name('company.settings.printing.preview');
    Route::post('/company/settings/printing/profiles', [PrintSettingsController::class, 'store'])
        ->middleware('company.permission:settings,manage')
        ->name('company.settings.printing.store');
    Route::put('/company/settings/printing/profiles/{profile}', [PrintSettingsController::class, 'update'])
        ->middleware('company.permission:settings,manage')
        ->name('company.settings.printing.update');
    Route::post('/company/settings/printing/profiles/{profile}/duplicate', [PrintSettingsController::class, 'duplicate'])
        ->middleware('company.permission:settings,manage')
        ->name('company.settings.printing.duplicate');
    Route::post('/company/settings/printing/profiles/{profile}/default', [PrintSettingsController::class, 'setDefault'])
        ->middleware('company.permission:settings,manage')
        ->name('company.settings.printing.default');
    Route::delete('/company/settings/printing/profiles/{profile}', [PrintSettingsController::class, 'destroy'])
        ->middleware('company.permission:settings,manage')
        ->name('company.settings.printing.destroy');

    Route::get('/company/settings/{category}', [CompanySettingsController::class, 'category'])
        ->middleware('company.permission:settings,view')
        ->whereIn('category', ['general', 'sales', 'purchases', 'inventory'])
        ->name('company.settings.category');

    Route::put('/company/settings', [CompanySettingsController::class, 'update'])
        ->middleware('company.permission:settings,manage')
        ->name('company.settings.update');

    // The business identity used by every document: upload (with optional crop
    // from the logo editor), replace, remove.
    Route::post('/company/branding/logo', [BrandingController::class, 'uploadLogo'])
        ->middleware('company.permission:settings,manage')
        ->name('company.branding.logo.upload');
    Route::delete('/company/branding/logo', [BrandingController::class, 'removeLogo'])
        ->middleware('company.permission:settings,manage')
        ->name('company.branding.logo.remove');

    // Same reasoning as contacts: a create-only role can reach the create form
    // without holding inventory.view, so inline product creation is not blocked
    // by a gate on a different action.
    Route::prefix('inventory')->middleware(['company.capability:inventory.core'])->group(function () {
        Route::get('/', [InventoryController::class, 'index'])->middleware('company.permission:inventory,view')->name('inventory.index');
        Route::get('/catalog', [CompanyProductImportController::class, 'catalog'])->middleware('company.permission:inventory,view')->name('inventory.catalog');
        Route::post('/catalog', [CompanyProductImportController::class, 'store'])
            ->middleware('company.permission:products,edit')
            ->name('inventory.catalog.store');

        // Spreadsheet import wizard. Creating products is a catalog-governance
        // action, so the whole wizard is gated on that permission.
        Route::middleware('can:catalog.manage')->group(function () {
            Route::get('/import', [ProductImportController::class, 'index'])->name('inventory.import');
            Route::post('/import/upload', [ProductImportController::class, 'upload'])->name('inventory.import.upload');
            Route::get('/import/{token}/preview', [ProductImportController::class, 'preview'])->name('inventory.import.preview');
            Route::get('/import/{token}/mapping', [ProductImportController::class, 'mapping'])->name('inventory.import.mapping');
            Route::post('/import/{token}/mapping', [ProductImportController::class, 'saveMapping'])->name('inventory.import.mapping.save');
            Route::get('/import/{token}/validate', [ProductImportController::class, 'validateRows'])->name('inventory.import.validate');
            Route::post('/import/{token}/confirm', [ProductImportController::class, 'confirm'])->name('inventory.import.confirm');
            Route::get('/import/{token}/result', [ProductImportController::class, 'result'])->name('inventory.import.result');
        });

        Route::get('/export.csv', [ProductExportController::class, 'csv'])
            ->middleware(['company.permission:products,edit', 'company.permission:products,view_cost'])
            ->name('inventory.export');
        Route::get('/import-template.csv', [ProductExportController::class, 'template'])
            ->middleware('company.permission:products,edit')
            ->name('inventory.import-template');

        Route::get('/movements', [InventoryController::class, 'movements'])->middleware('company.permission:inventory,view')->name('inventory.movements');
        Route::get('/low-stock', [InventoryController::class, 'lowStock'])->middleware('company.permission:inventory,view')->name('inventory.low-stock');
        Route::get('/valuation', [InventoryController::class, 'valuation'])->middleware('company.permission:inventory,view')->name('inventory.valuation');
        Route::post('/adjust', [InventoryController::class, 'adjust'])->middleware('company.permission:inventory,adjustStock')->name('inventory.adjust');
        Route::get('/add', [ProductController::class, 'create'])->middleware('company.permission:products,create')->name('inventory.create');
        Route::post('/', [ProductController::class, 'store'])->middleware('company.permission:products,create')->name('inventory.store');
        Route::get('/product/{id}', [ProductController::class, 'show'])->middleware('company.permission:products,view')->name('inventory.show');
        Route::get('/product/{id}/edit', [ProductController::class, 'edit'])->middleware('company.permission:products,edit')->name('inventory.edit');
        Route::put('/product/{id}', [ProductController::class, 'update'])->middleware('company.permission:products,edit')->name('inventory.update');
        Route::delete('/product/{id}', [ProductController::class, 'destroy'])->middleware('company.permission:products,delete')->name('inventory.destroy');
        Route::post('/product/{id}/archive', [ProductController::class, 'archive'])->middleware('company.permission:products,edit')->name('inventory.archive');
        Route::post('/product/{id}/unarchive', [ProductController::class, 'unarchive'])->middleware('company.permission:products,edit')->name('inventory.unarchive');
        Route::get('/generate-sku', [ProductController::class, 'generateSku'])->middleware('company.permission:products,create')->name('inventory.generate-sku');
    });

    Route::prefix('purchases')->middleware(['company.capability:purchasing.core', 'company.permission:purchases,view'])->group(function () {
        Route::get('/', [PurchaseController::class, 'index'])->name('purchases.index');
        Route::get('/new', [PurchaseController::class, 'create'])->middleware('company.permission:purchases,create')->name('purchases.create');
        Route::post('/', [PurchaseController::class, 'store'])->middleware('company.permission:purchases,create')->name('purchases.store');
        Route::get('/returns', [PurchaseReturnController::class, 'index'])->middleware(['company.capability:returns.core', 'company.permission:returns,view'])->name('purchases.returns.index');
        Route::get('/returns/{id}', [PurchaseReturnController::class, 'show'])->middleware(['company.capability:returns.core', 'company.permission:returns,view'])->name('purchases.returns.show');
        // Must precede /{id}/print or "bulk" is parsed as an id.
        Route::get('/bulk/print', [PurchaseController::class, 'bulkPrint'])->middleware('company.permission:purchases,print')->name('purchases.bulk.print');
        Route::get('/{id}/print', [PurchaseController::class, 'printBill'])->middleware('company.permission:purchases,print')->name('purchases.print');
        Route::get('/{id}/pdf', [PurchaseController::class, 'pdf'])->middleware('company.permission:purchases,print')->name('purchases.pdf');
        // Bulk routes must precede the {id} routes or "bulk" is parsed as an id.
        Route::post('/bulk/pdf', [DocumentPdfController::class, 'purchaseBills'])->middleware('company.permission:purchases,print')->name('purchases.bulk.pdf');
        Route::post('/bulk/delete', [PurchaseController::class, 'bulkDestroy'])->middleware('company.permission:purchases,delete')->name('purchases.bulk.destroy');
        Route::get('/{id}', [PurchaseController::class, 'show'])->name('purchases.show');
        Route::delete('/{id}', [PurchaseController::class, 'destroy'])->middleware('company.permission:purchases,delete')->name('purchases.destroy');
    });

    Route::prefix('sales')->middleware(['company.capability:sales.core', 'company.permission:sales,view'])->group(function () {
        Route::get('/', [SaleController::class, 'index'])->name('sales.index');
        Route::post('/', [SaleController::class, 'store'])->middleware('company.permission:sales,create')->name('sales.store');
        Route::get('/pos', [SaleController::class, 'create'])->middleware('company.permission:sales,create')->name('sales.pos');
        Route::get('/pos/products', [SaleController::class, 'posProducts'])
            ->middleware(['company.permission:sales,create', 'throttle:300,1'])
            ->name('sales.pos.products');
        Route::get('/returns', [SaleReturnController::class, 'index'])->middleware(['company.capability:returns.core', 'company.permission:returns,view'])->name('sales.returns.index');
        Route::get('/returns/{id}', [SaleReturnController::class, 'show'])->middleware(['company.capability:returns.core', 'company.permission:returns,view'])->name('sales.returns.show');
        // A return rendered as its own document, shaped by its type's profile.
        Route::get('/returns/{id}/pdf', [DocumentPdfController::class, 'returnDocument'])->middleware(['company.capability:returns.core', 'company.permission:returns,view'])->name('sales.returns.pdf');
        // Must precede /{id}/print or "bulk" is parsed as an id.
        Route::get('/bulk/print', [SaleController::class, 'bulkPrint'])->middleware('company.permission:sales,printInvoice')->name('sales.bulk.print');
        Route::get('/{id}/print', [SaleController::class, 'printInvoice'])->middleware('company.permission:sales,printInvoice')->name('sales.print');
        Route::get('/{id}/pdf', [DocumentPdfController::class, 'invoice'])->middleware('company.permission:sales,printInvoice')->name('sales.pdf');
        // A counter receipt is its own document type: a shop prints an A4
        // invoice for the customer and an 80 mm receipt for the counter.
        Route::get('/{id}/receipt-pdf', [DocumentPdfController::class, 'receipt'])->middleware('company.permission:sales,printInvoice')->name('sales.receipt-pdf');
        // The receipt's print surface: profile selection, browser print, share.
        Route::get('/{id}/receipt-print', [SaleController::class, 'printReceipt'])->middleware('company.permission:sales,printInvoice')->name('sales.receipt-print');
        // Bulk routes must precede /{id} or "bulk" is parsed as an id.
        Route::post('/bulk/pdf', [DocumentPdfController::class, 'invoices'])->middleware('company.permission:sales,printInvoice')->name('sales.bulk.pdf');
        Route::post('/bulk/delete', [SaleController::class, 'bulkDestroy'])->middleware('company.permission:sales,delete')->name('sales.bulk.destroy');
        Route::get('/{id}', [SaleController::class, 'show'])->name('sales.show');
        Route::get('/{id}/receipt', [SaleController::class, 'receipt'])->name('sales.receipt');
        Route::delete('/{id}', [SaleController::class, 'destroy'])->middleware('company.permission:sales,delete')->name('sales.destroy');
    });

    Route::prefix('expenses')->middleware(['company.capability:expenses.core', 'company.permission:expenses,view'])->group(function () {
        Route::get('/', [ExpenseController::class, 'index'])->name('expenses.index');
        Route::get('/new', [ExpenseController::class, 'create'])->middleware('company.permission:expenses,create')->name('expenses.create');
        Route::post('/', [ExpenseController::class, 'store'])->middleware('company.permission:expenses,create')->name('expenses.store');
        Route::get('/categories', [ExpenseController::class, 'listCategories'])->name('expenses.categories');
        Route::post('/categories', [ExpenseController::class, 'storeCategory'])->middleware('company.permission:expenses,create')->name('expenses.categories.store');
        Route::put('/categories/{category}', [ExpenseController::class, 'updateCategory'])->middleware('company.permission:expenses,create')->name('expenses.categories.update');
        Route::delete('/categories/{category}', [ExpenseController::class, 'archiveCategory'])->middleware('company.permission:expenses,create')->name('expenses.categories.archive');
        Route::get('/{id}/edit', [ExpenseController::class, 'edit'])->middleware('company.permission:expenses,create')->name('expenses.edit');
        Route::put('/{id}', [ExpenseController::class, 'update'])->middleware('company.permission:expenses,create')->name('expenses.update');
        Route::delete('/{id}', [ExpenseController::class, 'destroy'])->middleware('company.permission:expenses,create')->name('expenses.destroy');
        Route::get('/{id}', [ExpenseController::class, 'show'])->name('expenses.show');
    });

    // The group view-gate is dropped here on purpose: a role may be granted
    // contacts.create on its own, and inline customer creation in POS must not
    // require contacts.view just to reach the create route.
    Route::prefix('contacts')->middleware(['company.capability:contacts.core'])->group(function () {
        Route::get('/', [ContactController::class, 'index'])->middleware('company.permission:contacts,view')->name('contacts.index');
        Route::get('/create', [ContactController::class, 'create'])->middleware('company.permission:contacts,create')->name('contacts.create');
        Route::get('/add', function () {
            return redirect('/contacts/create');
        })->middleware('company.permission:contacts,create');
        Route::post('/', [ContactController::class, 'store'])->middleware('company.permission:contacts,create')->name('contacts.store');
        Route::get('/{id}', [ContactController::class, 'show'])->middleware('company.permission:contacts,view')->name('contacts.show');
        Route::put('/{id}', [ContactController::class, 'update'])->middleware('company.permission:contacts,edit')->name('contacts.update');
        Route::delete('/{id}', [ContactController::class, 'destroy'])->middleware('company.permission:contacts,delete')->name('contacts.destroy');
    });

    // Stitching & tailoring. The module owns its own routes and tables;
    // capability decides availability, permissions decide access.
    Route::prefix('stitching')
        ->name('stitching.')
        ->middleware(['company.capability:stitching.core'])
        ->group(function () {
            Route::get('/', [StitchingDashboardController::class, 'index'])
                ->middleware('company.permission:stitching,view')
                ->name('dashboard');

            Route::get('/customers/lookup', [StitchingOrderController::class, 'customerLookup'])
                ->name('customers.lookup');

            Route::get('/settings', [StitchingSettingsController::class, 'edit'])
                ->middleware('company.permission:stitching,manageSettings')
                ->name('settings.edit');
            Route::put('/settings', [StitchingSettingsController::class, 'update'])
                ->middleware('company.permission:stitching,manageSettings')
                ->name('settings.update');

            Route::get('/reports', [StitchingReportController::class, 'index'])
                ->middleware('company.permission:stitching,viewReports')
                ->name('reports.index');
            Route::get('/reports/export', [StitchingReportController::class, 'export'])
                ->middleware('company.permission:stitching,viewReports')
                ->name('reports.export');

            Route::prefix('orders')->name('orders.')->group(function () {
                Route::get('/', [StitchingOrderController::class, 'index'])
                    ->middleware('company.permission:stitching,view')
                    ->name('index');
                Route::get('/create', [StitchingOrderController::class, 'create'])
                    ->middleware('company.permission:stitching,create')
                    ->name('create');
                Route::post('/', [StitchingOrderController::class, 'store'])
                    ->middleware('company.permission:stitching,create')
                    ->name('store');
                // Keep create above {order}: "create" is not an id.
                Route::get('/{order}', [StitchingOrderController::class, 'show'])
                    ->middleware('company.permission:stitching,view')
                    ->name('show');
                Route::get('/{order}/edit', [StitchingOrderController::class, 'edit'])
                    ->middleware('company.permission:stitching,edit')
                    ->name('edit');
                Route::put('/{order}', [StitchingOrderController::class, 'update'])
                    ->middleware('company.permission:stitching,edit')
                    ->name('update');

                // Receipts on the shared printing pipeline: profile resolution,
                // paper and layout come from the Printing domain.
                Route::get('/{order}/print', [StitchingPrintController::class, 'print'])
                    ->middleware('company.permission:stitching,print')
                    ->name('print');
                Route::get('/{order}/pdf', [StitchingPrintController::class, 'pdf'])
                    ->middleware('company.permission:stitching,print')
                    ->name('pdf');

                // Production workflow. A normal transition needs update_status;
                // an override additionally needs override_status (checked in
                // the controller because it depends on the requested flag).
                Route::post('/{order}/status', [StitchingOrderController::class, 'updateStatus'])
                    ->middleware('company.permission:stitching,updateStatus')
                    ->name('status');
                Route::post('/{order}/tailor', [StitchingOrderController::class, 'assignTailor'])
                    ->middleware('company.permission:stitching,assignTailor')
                    ->name('tailor');
                Route::post('/{order}/delivery-date', [StitchingOrderController::class, 'changeDeliveryDate'])
                    ->middleware('company.permission:stitching,overrideDelivery')
                    ->name('delivery-date');
                Route::post('/{order}/cancel', [StitchingOrderController::class, 'cancel'])
                    ->middleware('company.permission:stitching,cancel')
                    ->name('cancel');
                Route::post('/{order}/payments', [StitchingOrderController::class, 'recordPayment'])
                    ->middleware('company.permission:stitching,recordPayment')
                    ->name('payments.store');
                Route::post('/{order}/payments/{transaction}/reverse', [StitchingOrderController::class, 'reversePayment'])
                    ->middleware('company.permission:stitching,reversePayment')
                    ->name('payments.reverse');
            });

            Route::prefix('measurement-profiles')->name('measurement-profiles.')->group(function () {
                Route::get('/lookup', [StitchingMeasurementProfileController::class, 'lookup'])
                    ->name('lookup');
                Route::get('/', [StitchingMeasurementProfileController::class, 'index'])
                    ->middleware('company.permission:stitching,manageMeasurements')
                    ->name('index');
                Route::post('/', [StitchingMeasurementProfileController::class, 'store'])
                    ->middleware('company.permission:stitching,manageMeasurements')
                    ->name('store');
                Route::put('/{profile}', [StitchingMeasurementProfileController::class, 'update'])
                    ->middleware('company.permission:stitching,manageMeasurements')
                    ->name('update');
                Route::delete('/{profile}', [StitchingMeasurementProfileController::class, 'destroy'])
                    ->middleware('company.permission:stitching,manageMeasurements')
                    ->name('destroy');
            });

            Route::prefix('garment-types')
                ->name('garment-types.')
                ->middleware('company.permission:stitching,manageGarmentTypes')
                ->group(function () {
                    Route::get('/', [StitchingGarmentTypeController::class, 'index'])->name('index');
                    Route::post('/', [StitchingGarmentTypeController::class, 'store'])->name('store');
                    // Starter catalog: copy-once installation, fully editable afterwards.
                    Route::post('/catalog', [StitchingGarmentTypeController::class, 'installCatalog'])->name('catalog.install-all');
                    Route::post('/catalog/{template}', [StitchingGarmentTypeController::class, 'installCatalogTemplate'])->name('catalog.install');
                    Route::put('/{garmentType}', [StitchingGarmentTypeController::class, 'update'])->name('update');
                    Route::post('/{garmentType}/fields', [StitchingGarmentTypeController::class, 'storeField'])->name('fields.store');
                    Route::put('/{garmentType}/fields/{field}', [StitchingGarmentTypeController::class, 'updateField'])->name('fields.update');
                });
        });

    Route::prefix('payments')->middleware(['company.capability:payments.core', 'company.permission:payments,view'])->group(function () {        Route::get('/', [PaymentController::class, 'index'])->name('payments.index');
        Route::post('/', [PaymentController::class, 'store'])->middleware('company.permission:payments,create')->name('payments.store');
        Route::post('/customer', [PaymentController::class, 'storeCustomerPayment'])->middleware('company.permission:payments,create')->name('payments.customer.store');
        Route::post('/supplier', [PaymentController::class, 'storeSupplierPayment'])->middleware('company.permission:payments,create')->name('payments.supplier.store');
        Route::delete('/{id}', [PaymentController::class, 'destroy'])->middleware('company.permission:payments,delete')->name('payments.destroy');
        Route::get('/print/receipt/{id}', [PaymentController::class, 'printPayment'])->name('payments.print');
        // A payment acknowledgement, on its document type's profile paper.
        Route::get('/{id}/pdf', [DocumentPdfController::class, 'paymentReceipt'])->name('payments.pdf');
    });

    Route::prefix('returns')->middleware('company.capability:returns.core')->group(function () {
        Route::get('/sale', function () {
            $sales = Sale::with('items.product', 'customer')
                ->orderBy('created_at', 'desc')
                ->limit(50)
                ->get();

            return Inertia::render('returns/ReturnPage', [
                'transactions' => $sales->toArray(),
                'type' => 'sale',
                'strategy' => 'sale-return',
                'title' => 'Sale Return',
                'isPurchase' => false,
                'backPath' => '/sales',
            ]);
        })->middleware('company.permission:returns,manage')->name('returns.sale.create');
        Route::get('/purchase', function () {
            $bills = PurchaseBill::with('items.product', 'supplier')
                ->orderBy('created_at', 'desc')
                ->limit(50)
                ->get();

            return Inertia::render('returns/ReturnPage', [
                'transactions' => $bills->toArray(),
                'type' => 'purchase',
                'strategy' => 'purchase-return',
                'title' => 'Purchase Return',
                'isPurchase' => true,
                'backPath' => '/purchases',
            ]);
        })->middleware('company.permission:returns,manage')->name('returns.purchase.create');

        // Canonical return workflow
        Route::post('/sale', [ReturnWorkflowController::class, 'storeSale'])->middleware('company.permission:returns,manage')->name('returns.sale.store');
        Route::post('/purchase', [ReturnWorkflowController::class, 'storePurchase'])->middleware('company.permission:returns,manage')->name('returns.purchase.store');
        Route::get('/{id}', [ReturnWorkflowController::class, 'show'])->middleware('company.permission:returns,view')->name('returns.show');
        // The return as a document: the record's own type (sale or purchase)
        // picks the document type and therefore its print profile.
        Route::get('/{id}/pdf', [DocumentPdfController::class, 'returnDocument'])->middleware('company.permission:returns,view')->name('returns.pdf');
        // The return's print surface for both return families.
        Route::get('/{id}/print', [ReturnWorkflowController::class, 'printReturn'])->middleware('company.permission:returns,view')->name('returns.print');
        Route::post('/{id}/complete', [ReturnWorkflowController::class, 'complete'])->middleware('company.permission:returns,manage')->name('returns.complete');
        Route::post('/{id}/cancel', [ReturnWorkflowController::class, 'cancel'])->middleware('company.permission:returns,manage')->name('returns.cancel');
        Route::post('/{id}/reverse', [ReturnWorkflowController::class, 'reverse'])->middleware('company.permission:returns,manage')->name('returns.reverse');
    });

    // Warehouse operational shell. The extension owns only these routes; shared
    // inventory, purchasing, sales and reporting remain their domain services.
    Route::prefix('warehouse')
        ->middleware(['company.capability:warehouse.core', 'company.permission:warehouse,view'])
        ->group(function () {
            Route::get('/', [WarehouseController::class, 'index'])->name('warehouse.index');
            Route::get('/reports', [WarehouseController::class, 'reports'])
                ->middleware([
                    'company.capability:reports.core',
                    'company.permission:reports,view',
                    'company.permission:warehouse,reports.view',
                ])
                ->name('warehouse.reports');
            Route::get('/adjustments', [WarehouseController::class, 'adjustments'])
                ->middleware('company.permission:inventory,adjustStock')
                ->name('warehouse.adjustments');
            Route::post('/adjustments', [WarehouseController::class, 'storeAdjustment'])
                ->middleware('company.permission:inventory,adjustStock')
                ->name('warehouse.adjustments.store');

            Route::prefix('production')
                ->middleware('company.capability:warehouse.production')
                ->group(function () {
                    Route::get('/', [ProductionController::class, 'index'])
                        ->middleware('company.permission:warehouse,production.view')
                        ->name('warehouse.production.index');
                    Route::get('/create', [ProductionController::class, 'create'])
                        ->middleware('company.permission:warehouse,production.create')
                        ->name('warehouse.production.create');
                    Route::post('/', [ProductionController::class, 'store'])
                        ->middleware('company.permission:warehouse,production.create')
                        ->name('warehouse.production.store');
                    Route::get('/{production}', [ProductionController::class, 'show'])
                        ->middleware('company.permission:warehouse,production.view')
                        ->name('warehouse.production.show');
                    Route::post('/{production}/reverse', [ProductionController::class, 'reverse'])
                        ->middleware('company.permission:warehouse,production.reverse')
                        ->name('warehouse.production.reverse');
                });
        });

    // Sending stock is Warehouse-only. Retail can only view and confirm.
    Route::prefix('transfers')
        ->name('transfers.')
        ->middleware(['company.capability:warehouse.core', 'company.capability:warehouse.transfers'])
        ->group(function () {
            Route::get('/create', [TransferController::class, 'create'])
                ->middleware('company.permission:warehouse,transfers.create')
                ->name('create');
            Route::post('/', [TransferController::class, 'store'])
                ->middleware('company.permission:warehouse,transfers.create')
                ->name('store');
            Route::post('/{transfer}/cancel', [TransferController::class, 'cancel'])
                ->middleware('company.permission:warehouse,transfers.cancel')
                ->name('cancel');
        });

    Route::prefix('transfers')
        ->name('transfers.')
        ->middleware('company.capability:warehouse.transfers.receive')
        ->group(function () {
            Route::get('/', [TransferController::class, 'index'])
                ->middleware('company.permission:warehouse,transfers.view')
                ->name('index');
            Route::get('/{transfer}', [TransferController::class, 'show'])
                ->middleware('company.permission:warehouse,transfers.view')
                ->name('show');
            Route::post('/{transfer}/confirm', [TransferController::class, 'confirm'])
                ->middleware('company.permission:warehouse,transfers.receive')
                ->name('confirm');
        });

    Route::prefix('notifications')->name('notifications.')->group(function () {
        Route::post('/{notification}/read', [NotificationController::class, 'read'])->name('read');
        Route::post('/read-all', [NotificationController::class, 'readAll'])->name('read-all');
    });

    // Reports
    Route::prefix('reports')->middleware(['company.capability:reports.core', 'company.permission:reports,view'])->group(function () {
        Route::get('/', [ReportController::class, 'index'])->name('reports.index');
        Route::get('/sales', [ReportController::class, 'salesRegister'])->name('reports.sales');
        Route::get('/sales/by-customer', [ReportController::class, 'salesByCustomer'])->name('reports.sales.by-customer');
        Route::get('/sales/top-products', [ReportController::class, 'topProducts'])->name('reports.sales.top-products');
        Route::get('/purchases', [ReportController::class, 'purchaseRegister'])->name('reports.purchases');
        Route::get('/stock', [ReportController::class, 'stockSummary'])
            ->middleware('company.permission:reports,view_financial')
            ->name('reports.stock');
        Route::get('/stock/print', [ReportController::class, 'printStock'])
            ->middleware(['company.permission:reports,print', 'company.permission:reports,view_financial'])
            ->name('reports.stock.print');
        Route::get('/stock/ledger', [ReportController::class, 'stockLedger'])->name('reports.stock.ledger');
        Route::get('/stock/low-stock', [ReportController::class, 'lowStock'])->name('reports.stock.low-stock');
        Route::get('/customers/ledger', [ReportController::class, 'customerLedger'])
            ->middleware('company.permission:reports,view_financial')
            ->name('reports.customers.ledger');
        Route::get('/suppliers/ledger', [ReportController::class, 'supplierLedger'])
            ->middleware('company.permission:reports,view_financial')
            ->name('reports.suppliers.ledger');
        Route::get('/day-book', [ReportController::class, 'dayBook'])
            ->middleware('company.permission:reports,view_financial')
            ->name('reports.day-book');
        Route::get('/financial-overview', [ReportController::class, 'financialOverview'])
            ->middleware('company.permission:reports,view_financial')
            ->name('reports.financial-overview');
        Route::get('/product-ledger', [ReportController::class, 'productTimeline'])
            ->middleware('company.permission:reports,view_financial')
            ->name('reports.product-ledger');
        Route::get('/sales/export/csv', [ReportController::class, 'exportSalesCsv'])->middleware('company.permission:reports,export')->name('reports.sales.export.csv');
        Route::get('/purchases/export/csv', [ReportController::class, 'exportPurchasesCsv'])->middleware('company.permission:reports,export')->name('reports.purchases.export.csv');
        Route::get('/stock/export/csv', [ReportController::class, 'exportStockCsv'])->middleware(['company.permission:reports,export', 'company.permission:reports,view_financial'])->name('reports.stock.export.csv');
        Route::get('/stock/export/excel', [ReportController::class, 'exportStockExcel'])->middleware(['company.permission:reports,export', 'company.permission:reports,view_financial'])->name('reports.stock.export.excel');
        Route::get('/stock/ledger/export/csv', [ReportController::class, 'exportStockLedgerCsv'])->middleware('company.permission:reports,export')->name('reports.stock.ledger.export.csv');
        Route::get('/stock/low-stock/export/csv', [ReportController::class, 'exportLowStockCsv'])->middleware('company.permission:reports,export')->name('reports.stock.low-stock.export.csv');
        Route::get('/day-book/export/csv', [ReportController::class, 'exportDayBookCsv'])->middleware(['company.permission:reports,export', 'company.permission:reports,view_financial'])->name('reports.day-book.export.csv');
        // Share & export endpoints
        Route::get('/share/{report}', [ReportShareController::class, 'share'])->middleware('company.permission:reports,export')->name('reports.share');
        Route::get('/share/download/{path}', [ReportShareController::class, 'download'])->middleware('company.permission:reports,export')->name('reports.share.download');
        // Legacy / backup pages
        Route::get('/cash-flow', [ReportController::class, 'cashFlow'])
            ->middleware('company.permission:reports,view_financial')
            ->name('reports.cash-flow');
        Route::get('/pnl', [ReportController::class, 'profit'])
            ->middleware('company.permission:reports,view_financial')
            ->name('reports.pnl');
        Route::get('/balance-sheet', [ReportController::class, 'balanceSheet'])
            ->middleware('company.permission:reports,view_financial')
            ->name('reports.balance-sheet');
        Route::get('/party', [ReportController::class, 'party'])
            ->middleware('company.permission:reports,view_financial')
            ->name('reports.party');
    });

    // Company employee management (company-scoped, no organization admin needed).
    Route::middleware('company.permission:employees,manage')->group(function () {
        Route::get('/company/employees', [CompanyEmployeeController::class, 'index'])->name('company.employees.index');
        Route::post('/company/employees', [CompanyEmployeeController::class, 'store'])->name('company.employees.store');
        Route::put('/company/employees/{user}', [CompanyEmployeeController::class, 'update'])->name('company.employees.update');
        Route::delete('/company/employees/{user}', [CompanyEmployeeController::class, 'destroy'])->name('company.employees.destroy');
        Route::post('/company/employees/{user}/password', [CompanyEmployeeController::class, 'resetPassword'])->name('company.employees.password');
        Route::get('/company/employees/{user}/capabilities', [EmployeeCapabilityController::class, 'show'])->name('company.employees.capabilities');
        Route::put('/company/employees/{user}/capabilities', [EmployeeCapabilityController::class, 'update'])->name('company.employees.capabilities.update');
    });

    // Salesmen can view their own commission.
    Route::middleware('company.permission:commissions,view')
        ->get('/company/commissions/mine', [CommissionController::class, 'mine'])
        ->name('company.commissions.mine');

    // Sales commission administration and calculator (company-scoped).
    Route::middleware('company.permission:commissions,manage')->group(function () {
        Route::get('/company/commissions', [CommissionController::class, 'index'])->name('company.commissions.index');
        Route::get('/company/commissions/calculator', [CommissionController::class, 'calculator'])->name('company.commissions.calculator');
        Route::post('/company/commissions/preview', [CommissionController::class, 'preview'])->name('company.commissions.preview');
        Route::post('/company/commissions', [CommissionController::class, 'store'])->name('company.commissions.store');
        Route::get('/company/commissions/{calculation}', [CommissionController::class, 'show'])->name('company.commissions.show');
        Route::post('/company/commissions/{calculation}/approve', [CommissionController::class, 'approve'])->name('company.commissions.approve');
        Route::post('/company/commissions/{calculation}/void', [CommissionController::class, 'void'])->name('company.commissions.void');
        Route::post('/company/commissions/{calculation}/adjust', [CommissionController::class, 'adjust'])->name('company.commissions.adjust');
        Route::post('/company/commissions/{calculation}/pay', [CommissionController::class, 'pay'])
            ->middleware('company.permission:commissions,payout')
            ->name('company.commissions.pay');

        Route::get('/company/commission-rules', [CommissionRuleController::class, 'index'])->name('company.commission-rules.index');
        Route::post('/company/commission-rules', [CommissionRuleController::class, 'store'])->name('company.commission-rules.store');
        Route::post('/company/commission-rules/{rule}/end', [CommissionRuleController::class, 'end'])->name('company.commission-rules.end');

        Route::get('/company/commission-settings', fn () => redirect()->route('company.settings.commissions'))
            ->name('company.commission-settings.edit');
        Route::put('/company/commission-settings', [CommissionSettingsController::class, 'update'])->name('company.commission-settings.update');
    });

}); // ← end auth + company middleware

Route::middleware(['auth', 'can:platform.admin'])
    ->prefix('platform')
    ->group(function () {
        Route::get('/companies', [GlobalCompanyController::class, 'index'])->name('platform.companies.index');
        Route::get('/users', [GlobalUserController::class, 'index'])->name('platform.users.index');
        Route::put('/users/{user}', [GlobalUserController::class, 'update'])->name('platform.users.update');
        Route::get('/admins', [PlatformAdminController::class, 'index'])->name('platform.admins.index');
        Route::post('/admins', [PlatformAdminController::class, 'store'])->name('platform.admins.store');
        Route::delete('/admins/{admin}', [PlatformAdminController::class, 'destroy'])->name('platform.admins.destroy');
    });

    // Platform Console: global/platform administration, intentionally outside company context.
Route::middleware(['auth', 'can:settings.access'])->prefix('settings')->group(function () {
    Route::get('/', [SettingsController::class, 'index'])->name('settings.index');
    Route::put('/', [SettingsController::class, 'update'])->name('settings.update');
    // Legacy global business/receipt pages duplicated company configuration
    // and had no navigation entry. Company settings are the single source.
    Route::get('/business', fn () => redirect()->route('settings.index'))->name('settings.business');
    Route::put('/business', [SettingsController::class, 'update'])->name('settings.business.update');
    Route::get('/receipt', fn () => redirect()->route('settings.index'))->name('settings.receipt');
    Route::get('/users', [UserAdministrationController::class, 'index'])->name('settings.users');
    Route::post('/users', [UserAdministrationController::class, 'unavailable'])->name('settings.users.store');
    Route::put('/users/{id}', [UserAdministrationController::class, 'unavailable'])->name('settings.users.update');
    Route::get('/permissions', [UserAdministrationController::class, 'permissions'])->name('settings.permissions');
    Route::post('/permissions/user/{id}', [UserAdministrationController::class, 'unavailable'])->name('settings.permissions.update');
    Route::get('/backup', [BackupController::class, 'index'])->name('settings.backup');
    Route::post('/backup', [BackupController::class, 'store'])->name('settings.backup.create');
    Route::post('/backup/inspect', [BackupController::class, 'inspectUpload'])->name('settings.backup.inspect');
    Route::post('/backup/restore/{restoreRun}', [BackupController::class, 'restore'])->name('settings.backup.restore');
    Route::get('/backup/{backup}/download', [BackupController::class, 'download'])->name('settings.backup.download');
    Route::post('/backup/{backup}/verify', [BackupController::class, 'verify'])->name('settings.backup.verify');
    Route::post('/backup/{backup}/inspect', [BackupController::class, 'inspectBackup'])->name('settings.backup.inspect.local');
    Route::delete('/backup/{backup}', [BackupController::class, 'destroy'])->name('settings.backup.delete');
    Route::get('/about', fn () => Inertia::render('settings/AboutSystem'))->name('settings.about');
});

Route::middleware(['auth', 'can:utilities.access'])->prefix('utilities')->group(function () {
    Route::get('/recycle-bin', [RecycleBinController::class, 'index'])->name('utilities.recycle-bin');
    Route::post('/recycle-bin/{type}/{id}/restore', [RecycleBinController::class, 'restore'])->name('utilities.recycle-bin.restore');
    Route::delete('/recycle-bin/{type}/{id}', [RecycleBinController::class, 'permanentDelete'])->name('utilities.recycle-bin.permanent-delete');
    Route::get('/audit-log', [AuditLogController::class, 'index'])->name('utilities.audit-log');
    Route::get('/system-health', [SystemHealthController::class, 'index'])->name('utilities.system-health');
});

// Guest-only routes (login, register, password reset)
require __DIR__.'/auth.php';
