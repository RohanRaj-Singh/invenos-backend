<?php

namespace Tests\Feature\Sales;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

class BulkSaleActionsTest extends CompanyTestCase
{
    private function productFor($company): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Bulk Product',
            'sku' => 'BULK-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 500,
            'track_inventory' => true,
            'allow_negative_stock' => true,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        DB::table('company_product_stock')->insert([
            'company_id' => $company->id,
            'product_id' => $product->id,
            'stock_quantity' => 500,
            'status' => 'in-stock',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $product;
    }

    private function payload(Product $product): array
    {
        return [
            'items' => [[
                'product_id' => $product->id,
                'quantity' => 1,
                'packaging_quantity' => 1,
                'packaging_name' => 'Piece',
                'unit_price' => 100,
                'total' => 100,
            ]],
            'amount_paid' => 100,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'source' => 'pos',
        ];
    }

    /** Create N sales for a company and return their ids. */
    private function seedSales($company, $user, Product $product, int $count): array
    {
        for ($i = 0; $i < $count; $i++) {
            $this->actingInCompany($user, $company)->post('/sales', $this->payload($product));
        }

        return Sale::forCompany($company->id)->orderBy('id')->pluck('id')->all();
    }

    public function test_bulk_pdf_returns_a_pdf_for_the_selected_sales(): void
    {
        $organization = $this->organization('BLK');
        $company = $this->company($organization, 'BLKCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $product = $this->productFor($company);

        $ids = $this->seedSales($company, $admin, $product, 3);

        $response = $this->actingInCompany($admin, $company)
            ->post('/sales/bulk/pdf', ['ids' => $ids]);

        $response->assertOk();
        $this->assertStringContainsString('application/pdf', $response->headers->get('content-type'));
        $this->assertStringStartsWith('%PDF', $response->getContent());
        $this->assertStringContainsString('attachment', (string) $response->headers->get('content-disposition'));
    }

    public function test_bulk_pdf_ignores_ids_from_another_company(): void
    {
        $organization = $this->organization('BLK2');
        $company = $this->company($organization, 'BLK2CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $product = $this->productFor($company);
        $ids = $this->seedSales($company, $admin, $product, 1);

        // A second company in the same organization.
        $other = $this->company($organization, 'BLK2B');
        $this->member($admin, $other, CompanyRole::Admin);
        $otherProduct = $this->productFor($other);

        $foreignIds = $this->actingInCompany($admin, $other)
            ->post('/sales', $this->payload($otherProduct))
            ->isRedirect() ? Sale::forCompany($other->id)->pluck('id')->all() : [];

        $this->assertNotEmpty($foreignIds);

        $response = $this->actingInCompany($admin, $company)
            ->post('/sales/bulk/pdf', ['ids' => array_merge($ids, $foreignIds)]);

        $response->assertOk();
    }

    public function test_bulk_pdf_rejects_more_than_fifty_documents(): void
    {
        $organization = $this->organization('BLK3');
        $company = $this->company($organization, 'BLK3CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/sales/bulk/pdf', ['ids' => range(1, 51)])
            ->assertSessionHasErrors('ids');
    }

    public function test_bulk_pdf_requires_at_least_one_id(): void
    {
        $organization = $this->organization('BLK4');
        $company = $this->company($organization, 'BLK4CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/sales/bulk/pdf', ['ids' => []])
            ->assertSessionHasErrors('ids');
    }

    public function test_platform_admin_can_bulk_delete_sales(): void
    {
        $organization = $this->organization('BLK5');
        $company = $this->company($organization, 'BLK5CO');
        // user() with the default 'admin' role also creates a PlatformAdmin row.
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);
        $product = $this->productFor($company);
        $ids = $this->seedSales($company, $admin, $product, 2);

        $this->actingInCompany($admin, $company)
            ->post('/sales/bulk/delete', ['ids' => $ids, 'reason' => 'Test cleanup'])
            ->assertRedirect();

        $this->assertSame(0, Sale::forCompany($company->id)->count());
        $this->assertSame(2, Sale::forCompany($company->id)->onlyTrashed()->count());
    }

    public function test_company_admin_without_platform_role_cannot_bulk_delete(): void
    {
        $organization = $this->organization('BLK6');
        $company = $this->company($organization, 'BLK6CO');

        // A salesman-role user has no PlatformAdmin row.
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Admin);
        $product = $this->productFor($company);
        $ids = $this->seedSales($company, $salesman, $product, 1);

        $this->actingInCompany($salesman, $company)
            ->post('/sales/bulk/delete', ['ids' => $ids])
            ->assertForbidden();

        $this->assertSame(1, Sale::forCompany($company->id)->count());
    }

    public function test_bulk_delete_requires_ids(): void
    {
        $organization = $this->organization('BLK7');
        $company = $this->company($organization, 'BLK7CO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        $this->actingInCompany($admin, $company)
            ->post('/sales/bulk/delete', ['ids' => []])
            ->assertSessionHasErrors('ids');
    }
}
