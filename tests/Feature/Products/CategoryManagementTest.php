<?php

namespace Tests\Feature\Products;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Company\CompanyTestCase;

class CategoryManagementTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_organization_admin_can_create_a_category(): void
    {
        [$user, $company] = $this->scenario();

        $this->actingInCompany($user, $company)
            ->post('/categories', ['name' => 'Beverages'])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Beverages');

        $this->assertDatabaseHas('product_categories', [
            'name' => 'Beverages',
            'organization_id' => $company->organization_id,
        ]);
    }

    public function test_duplicate_category_names_are_rejected_within_the_organization(): void
    {
        [$user, $company] = $this->scenario();

        $this->actingInCompany($user, $company)
            ->post('/categories', ['name' => 'Beverages'])
            ->assertCreated();

        $this->actingInCompany($user, $company)
            ->post('/categories', ['name' => 'Beverages'])
            ->assertSessionHasErrors('name');

        $this->assertSame(1, Category::forOrganization($company->organization_id)->count());
    }

    public function test_category_creation_requires_catalog_permission(): void
    {
        [$user, $company] = $this->scenario(CompanyRole::Cashier, OrganizationRole::Member);

        $this->actingInCompany($user, $company)
            ->post('/categories', ['name' => 'Beverages'])
            ->assertForbidden();
    }

    public function test_created_category_can_be_assigned_to_a_product(): void
    {
        [$user, $company] = $this->scenario();

        $categoryId = $this->actingInCompany($user, $company)
            ->post('/categories', ['name' => 'Beverages'])
            ->assertCreated()
            ->json('data.id');

        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Tea',
            'sku' => 'TEA-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 0,
            'category_id' => $categoryId,
        ]);

        $this->assertSame($categoryId, $product->fresh()->category_id);
    }

    private function scenario(CompanyRole $role = CompanyRole::Admin, OrganizationRole $orgRole = OrganizationRole::Admin): array
    {
        $organization = $this->organization('CAT');
        $company = $this->company($organization, 'CAT-A');
        $user = $this->user();
        $this->member($user, $company, $role, organizationRole: $orgRole);

        return [$user, $company];
    }
}
