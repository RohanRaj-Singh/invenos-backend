<?php

namespace Tests\Feature\Products;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Category;
use App\Models\Product;
use App\Models\SellingUnit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Company\CompanyTestCase;

class ProductExportTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_exports_adopted_products_with_the_expected_columns(): void
    {
        [$company, $user] = $this->scenario();
        $product = $this->product($company, 'EXPORT-1', 'Exported Product');

        $response = $this->actingInCompany($user, $company)->get('/inventory/export.csv?status=all');

        $response->assertOk();
        $content = $response->streamedContent();

        $this->assertStringContainsString('SKU', $content);
        $this->assertStringContainsString('Exported Product', $content);
        $this->assertStringContainsString('EXPORT-1', $content);
    }

    public function test_export_respects_company_isolation(): void
    {
        [$companyA, $userA] = $this->scenario('EXPA');
        $companyB = $this->company($companyA->organization, 'EXPB');

        $this->product($companyA, 'COMPANY-A-1', 'Company A Product');

        $content = $this->actingInCompany($userA, $companyA)
            ->get('/inventory/export.csv?status=all')
            ->streamedContent();

        $this->assertStringContainsString('Company A Product', $content);
        $this->assertStringNotContainsString('COMPANY-B-1', $content);
    }

    public function test_export_filters_by_search(): void
    {
        [$company, $user] = $this->scenario();
        $this->product($company, 'MATCH-1', 'Green Tea');
        $this->product($company, 'OTHER-1', 'Coffee Beans');

        $content = $this->actingInCompany($user, $company)
            ->get('/inventory/export.csv?status=all&search=Green')
            ->streamedContent();

        $this->assertStringContainsString('Green Tea', $content);
        $this->assertStringNotContainsString('Coffee Beans', $content);
    }

    public function test_export_accepts_a_selected_subset(): void
    {
        [$company, $user] = $this->scenario();
        $first = $this->product($company, 'SELECT-1', 'Selected Product');
        $this->product($company, 'SELECT-2', 'Unselected Product');

        $content = $this->actingInCompany($user, $company)
            ->get("/inventory/export.csv?status=all&ids[]={$first->id}")
            ->streamedContent();

        $this->assertStringContainsString('Selected Product', $content);
        $this->assertStringNotContainsString('Unselected Product', $content);
    }

    public function test_export_requires_company_product_permission(): void
    {
        [$company, $cashier] = $this->scenario('EXPC', CompanyRole::Cashier, OrganizationRole::Member);

        $this->actingInCompany($cashier, $company)
            ->get('/inventory/export.csv')
            ->assertForbidden();
    }

    private function scenario(
        string $code = 'EXP',
        CompanyRole $role = CompanyRole::Admin,
        OrganizationRole $organizationRole = OrganizationRole::Admin,
    ): array {
        $organization = $this->organization($code);
        $company = $this->company($organization, $code . 'A');
        $user = $this->user();
        $this->member($user, $company, $role, organizationRole: $organizationRole);

        return [$company, $user];
    }

    private function product(\App\Models\Company $company, string $sku, string $name): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => $name,
            'sku' => $sku,
            'base_unit_id' => 'piece',
            'stock_quantity' => 5,
            'track_inventory' => true,
        ]);

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        $this->adopt($company, $product);

        return $product;
    }
}
