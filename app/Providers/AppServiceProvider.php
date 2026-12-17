<?php

namespace App\Providers;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Authorization\PermissionCatalog;
use App\Domains\Company\CompanyContext;
use App\Domains\Company\Services\CompanyCapabilityService;
use App\Domains\Company\Services\CompanyResolver;
use App\Domains\Contracts\InventoryOperations;
use App\Domains\Contracts\LedgerOperations;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Ledger\CashLedgerService;
use App\Domains\Organization\OrganizationContext;
use App\Domains\Organization\Services\OrganizationResolver;
use App\Domains\Settings\Services\CompanySettingService;
use App\Models\PurchaseBill;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->scoped(CompanyContext::class, fn () => new CompanyContext);
        $this->app->scoped(OrganizationContext::class, fn () => new OrganizationContext);
        // One resolver instance per request: repeated context, membership and
        // role reads reuse their memo rather than querying again.
        $this->app->scoped(CompanyResolver::class);
        $this->app->scoped(OrganizationResolver::class);
        $this->app->scoped(AuthorizationService::class);
        $this->app->scoped(CompanyCapabilityService::class);
        $this->app->scoped(CompanySettingService::class);
        $this->app->bind(InventoryOperations::class, InventoryService::class);
        $this->app->bind(LedgerOperations::class, CashLedgerService::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Return documents store lowercase reference types ('sale',
        // 'purchase_bill'), so the morph map must resolve them to models.
        Relation::morphMap([
            'sale' => Sale::class,
            'sale_bill' => Sale::class,
            'purchase' => PurchaseBill::class,
            'purchase_bill' => PurchaseBill::class,
        ]);

        // Length is the rule that actually resists guessing. Local/testing stays
        // at Laravel's 8 so existing fixtures remain usable.
        Password::defaults(fn () => app()->isProduction()
            ? Password::min(12)
            : Password::min(8));

        // Platform administration is deliberately separate from organization
        // and company authorization. The legacy user role only classifies a
        // platform administrator; scoped roles live on the membership pivots.
        $platformAllows = fn (User $user, string $permission) => app(AuthorizationService::class)
            ->platformAllows($user, $permission);

        Gate::define('settings.access', fn (User $user) => $platformAllows($user, PermissionCatalog::PLATFORM_SETTINGS_ACCESS));
        Gate::define('utilities.access', fn (User $user) => $platformAllows($user, PermissionCatalog::PLATFORM_UTILITIES_ACCESS));
        Gate::define('platform.organizations.provision', fn (User $user) => $platformAllows($user, PermissionCatalog::PLATFORM_ORGANIZATIONS_PROVISION));

        // Product catalog mutation. Organization templates are governed by the
        // organization catalog permission; a company-owned product is governed
        // by that company's products.edit permission.
        Gate::define('catalog.manage', function (User $user) {
            $auth = app(AuthorizationService::class);

            return $auth->catalogAllows($user)
                || $auth->currentCompanyAllows($user, 'products.edit');
        });

        // Platform administration is backed by the platform_admins table.
        Gate::define('platform.admin', fn (User $user) => \App\Models\PlatformAdmin::isPlatformAdmin($user->id));

        // ─── Lifecycle Permission Gates ─────────────────────────
        // Lifecycle remains platform-only until delegated lifecycle policies
        // are deliberately introduced.

        Gate::define('lifecycle.delete-sales', fn (User $user) => $platformAllows($user, 'lifecycle.delete-sales'));
        Gate::define('lifecycle.restore-sales', fn (User $user) => $platformAllows($user, 'lifecycle.restore-sales'));

        Gate::define('lifecycle.delete-purchases', fn (User $user) => $platformAllows($user, 'lifecycle.delete-purchases'));
        Gate::define('lifecycle.restore-purchases', fn (User $user) => $platformAllows($user, 'lifecycle.restore-purchases'));

        Gate::define('lifecycle.delete-products', fn (User $user) => $platformAllows($user, 'lifecycle.delete-products'));
        Gate::define('lifecycle.archive-products', fn (User $user) => $platformAllows($user, 'lifecycle.archive-products'));
        Gate::define('lifecycle.archive-contacts', fn (User $user) => $platformAllows($user, 'lifecycle.archive-contacts'));

        Gate::define('lifecycle.view-recycle-bin', fn (User $user) => $platformAllows($user, 'lifecycle.view-recycle-bin'));
        Gate::define('lifecycle.restore-recycle-bin', fn (User $user) => $platformAllows($user, 'lifecycle.restore-recycle-bin'));
        Gate::define('lifecycle.permanent-delete', fn (User $user) => $platformAllows($user, 'lifecycle.permanent-delete'));

        // Field-level audit for sensitive business changes. One writer
        // (AuditService) and one observer, not a logging system per module.
        foreach ([
            \App\Models\Sale::class,
            \App\Models\SaleItem::class,
            \App\Models\PurchaseBill::class,
            \App\Models\Expense::class,
            \App\Models\StitchingOrder::class,
            \App\Models\FinancialTransaction::class,
            \App\Models\StaffLedgerEntry::class,
            \App\Models\PayrollRun::class,
            \App\Models\PayrollItem::class,
            \App\Models\StitchingProductionJob::class,
            \App\Models\StitchingCommissionCalculation::class,
            \App\Models\StaffSalaryStructure::class,
            \App\Models\ReturnModel::class,
            \App\Models\StitchingProductionExpense::class,
        ] as $auditedModel) {
            $auditedModel::observe(\App\Services\Lifecycle\AuditObserver::class);
        }
    }
}
