<?php

namespace Tests\Feature\Products;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Products\Services\ProductSpreadsheetService;
use App\Models\Category;
use App\Models\Product;
use App\Models\SellingUnit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Tests\Feature\Company\CompanyTestCase;

class ProductSpreadsheetServiceTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_detects_columns_from_common_header_names(): void
    {
        $mapping = app(ProductSpreadsheetService::class)->detectMapping([
            'Product Name', 'SKU', 'Purchase Price', 'Selling Price', 'Category', 'Barcode',
        ]);

        $this->assertSame(0, $mapping['name']);
        $this->assertSame(1, $mapping['sku']);
        $this->assertSame(2, $mapping['default_purchase_cost']);
        $this->assertSame(3, $mapping['sale_price']);
        $this->assertSame(4, $mapping['category']);
        $this->assertSame(5, $mapping['barcode']);
        $this->assertNull($mapping['location']);
    }

    public function test_reads_csv_files(): void
    {
        $path = $this->writeCsv([
            ['Product Name', 'SKU', 'Selling Price'],
            ['Tea', 'TEA-1', '250'],
            ['Coffee', 'COF-1', '900'],
        ]);

        $parsed = app(ProductSpreadsheetService::class)->read($path, 'csv');

        $this->assertSame(['Product Name', 'SKU', 'Selling Price'], $parsed['headers']);
        $this->assertCount(2, $parsed['rows']);
        $this->assertSame('Tea', $parsed['rows'][0][0]);
    }

    public function test_reads_xlsx_files(): void
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();
        $sheet->fromArray([['Product Name', 'SKU'], ['Bulk Tea', 'BT-1']]);

        $path = $this->scratchPath('products.xlsx');
        (new Xlsx($spreadsheet))->save($path);

        $parsed = app(ProductSpreadsheetService::class)->read($path, 'xlsx');

        $this->assertSame(['Product Name', 'SKU'], $parsed['headers']);
        $this->assertSame('Bulk Tea', $parsed['rows'][0][0]);
    }

    public function test_rejects_files_over_the_row_cap(): void
    {
        $rows = [['Name', 'SKU']];

        for ($i = 0; $i <= ProductSpreadsheetService::MAX_ROWS; $i++) {
            $rows[] = ["Product {$i}", "SKU-{$i}"];
        }

        $path = $this->writeCsv($rows);

        $this->expectException(\InvalidArgumentException::class);

        app(ProductSpreadsheetService::class)->read($path, 'csv');
    }

    public function test_validation_flags_missing_required_duplicate_and_invalid_values(): void
    {
        [$company] = $this->scenario();
        $organizationId = $company->organization_id;

        Product::create([
            'organization_id' => $organizationId,
            'name' => 'Existing',
            'sku' => 'EXISTING-1',
            'base_unit_id' => 'piece',
        ]);

        $mapping = ['name' => 0, 'sku' => 1, 'sale_price' => 2];
        $rows = [
            ['New Product', 'NEW-1', '100'],
            ['', 'NO-NAME-1', '100'],
            ['No SKU', '', '100'],
            ['Bad Price', 'BAD-1', 'abc'],
            ['Duplicate In File', 'NEW-1', '100'],
            ['Already Exists', 'EXISTING-1', '100'],
        ];

        $validation = app(ProductSpreadsheetService::class)->validateRows($rows, $mapping, $organizationId);

        $this->assertSame(6, $validation['totals']['rows']);
        $this->assertSame(1, $validation['totals']['valid']);
        $this->assertSame(2, $validation['totals']['missing_required']);
        $this->assertSame(2, $validation['totals']['duplicate']);
        $this->assertNotEmpty($validation['rows'][3]['errors']);
    }

    public function test_import_creates_products_only_for_valid_rows(): void
    {
        [$company, $user] = $this->scenario();
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $mapping = ['name' => 0, 'sku' => 1, 'sale_price' => 2, 'category' => 3, 'opening_stock' => 4];
        $rows = [
            ['Green Tea', 'GT-1', '150', 'Beverages', '12'],
            ['', 'BROKEN-1', '10', '', '0'],
        ];

        $result = app(ProductSpreadsheetService::class)->import(
            $rows,
            $mapping,
            $company->organization_id,
            $user,
        );

        $this->assertSame(1, $result['imported']);
        $this->assertSame(1, $result['skipped']);
        $this->assertSame(0, $result['failed']);

        $product = Product::where('sku', 'GT-1')->firstOrFail();
        $this->assertSame('Green Tea', $product->name);
        $this->assertNotNull($product->category_id);
        $this->assertSame('Beverages', Category::find($product->category_id)->name);
        $this->assertDatabaseHas('selling_units', ['product_id' => $product->id, 'sale_price' => 150]);
    }

    public function test_import_creates_products_for_the_active_company_only(): void
    {
        $organization = $this->organization('IMP');
        $companyA = $this->company($organization, 'IMPA');
        $companyB = $this->company($organization, 'IMPB');
        $user = $this->user();
        $this->member($user, $companyA, CompanyRole::Admin);
        $this->member($user, $companyB, CompanyRole::Admin);

        app(CompanyContext::class)->set($companyA, collect([$companyA]), CompanyRole::Admin);

        $result = app(ProductSpreadsheetService::class)->import(
            [['Scoped Product', 'SCOPE-1']],
            ['name' => 0, 'sku' => 1],
            $organization->id,
            $user,
        );

        $product = Product::where('sku', 'SCOPE-1')->firstOrFail();
        $this->assertSame(1, $result['imported']);

        $this->assertSame($companyA->id, (int) $product->fresh()->company_id);
        $this->assertSame(0, Product::withoutGlobalScopes()->where('company_id', $companyB->id)->count());
    }

    public function test_import_skips_rows_marked_by_the_operator(): void
    {
        [$company, $user] = $this->scenario();
        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Admin);

        $result = app(ProductSpreadsheetService::class)->import(
            [['Kept', 'KEEP-1'], ['Skipped', 'SKIP-1']],
            ['name' => 0, 'sku' => 1],
            $company->organization_id,
            $user,
            [1],
        );

        $this->assertSame(1, $result['imported']);
        $this->assertSame(1, $result['skipped']);
        $this->assertDatabaseMissing('products', ['sku' => 'SKIP-1']);
    }

    private function scenario(): array
    {
        $organization = $this->organization('IMP');
        $company = $this->company($organization, 'IMPA');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin);

        return [$company, $user];
    }

    private function writeCsv(array $rows): string
    {
        $path = $this->scratchPath('import-' . uniqid() . '.csv');
        $handle = fopen($path, 'w');

        foreach ($rows as $row) {
            fputcsv($handle, $row);
        }

        fclose($handle);

        return $path;
    }

    private function scratchPath(string $name): string
    {
        $directory = storage_path('app/private/test-imports');

        if (! is_dir($directory)) {
            mkdir($directory, 0777, true);
        }

        return $directory . DIRECTORY_SEPARATOR . $name;
    }
}
