<?php

namespace Tests\Feature\Architecture;

use App\Domains\Contracts\InventoryOperations;
use App\Domains\Contracts\LedgerOperations;
use App\Domains\Inventory\Services\InventoryService;
use App\Domains\Ledger\CashLedgerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class ArchitectureTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_contracts_are_bound_to_real_implementations(): void
    {
        $this->assertInstanceOf(InventoryService::class, app(InventoryOperations::class));
        $this->assertInstanceOf(CashLedgerService::class, app(LedgerOperations::class));
    }

    public function test_core_operational_tables_exist(): void
    {
        foreach (['contacts', 'products', 'sales', 'purchase_bills', 'expenses', 'company_capabilities'] as $table) {
            $this->assertTrue(Schema::hasTable($table), "Missing: $table");
        }
    }

    public function test_stock_writes_are_confined_to_inventory(): void
    {
        $paths = [
            'app/Domains/Sales',
            'app/Domains/Purchasing',
            'app/Domains/Products',
            'app/Domains/Returns',
        ];

        $forbidden = [
            'InventoryTransaction::create',
            "increment('stock_quantity'",
            "decrement('stock_quantity'",
            "update(['stock_quantity'",
        ];

        foreach ($paths as $path) {
            foreach (File::allFiles(base_path($path)) as $file) {
                if ($file->getExtension() !== 'php') {
                    continue;
                }

                $contents = File::get($file->getPathname());
                foreach ($forbidden as $needle) {
                    $this->assertStringNotContainsString(
                        $needle,
                        $contents,
                        "{$file->getRelativePathname()} writes stock outside Inventory."
                    );
                }
            }
        }
    }

    public function test_retired_transaction_engine_is_not_used_by_live_domains(): void
    {
        foreach (['Sales', 'Purchasing', 'Returns', 'Products', 'Payments'] as $domain) {
            foreach (File::allFiles(base_path("app/Domains/{$domain}")) as $file) {
                if ($file->getExtension() !== 'php') {
                    continue;
                }

                $this->assertStringNotContainsString(
                    'TransactionEngine',
                    File::get($file->getPathname()),
                    "{$file->getRelativePathname()} depends on the retired TransactionEngine."
                );
            }
        }
    }

    public function test_service_contracts_are_real_interfaces_not_comment_stubs(): void
    {
        $this->assertFileExists(app_path('Domains/Contracts/InventoryOperations.php'));
        $this->assertFileExists(app_path('Domains/Contracts/LedgerOperations.php'));
        $this->assertFileDoesNotExist(app_path('Domains/Contracts/ServiceContracts.php'));
    }

    public function test_live_pages_do_not_import_mock_data_stores(): void
    {
        foreach (File::allFiles(resource_path('js/Pages')) as $file) {
            if (! in_array($file->getExtension(), ['ts', 'tsx'], true)) {
                continue;
            }

            if (str_contains($file->getFilename(), 'Prototype')) {
                continue;
            }

            $contents = File::get($file->getPathname());
            $this->assertStringNotContainsString(
                "from '@/data/",
                $contents,
                "{$file->getRelativePathname()} must use backend-owned data."
            );
        }
    }

    public function test_frontend_navigation_is_registry_driven(): void
    {
        $sidebar = File::get(resource_path('js/layouts/Sidebar.tsx'));
        $bottom = File::get(resource_path('js/layouts/BottomNav.tsx'));

        $this->assertStringContainsString("from '@/features/navigation/registry'", $sidebar);
        $this->assertStringContainsString("from '@/features/navigation/registry'", $bottom);
    }
}
