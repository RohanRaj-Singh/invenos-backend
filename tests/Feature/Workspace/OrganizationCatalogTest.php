<?php

namespace Tests\Feature\Workspace;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Domains\Products\Services\ProductTemplateService;
use App\Models\Category;
use App\Models\CompanyProductStock;
use App\Models\Product;
use App\Models\ProductTemplate;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

/**
 * The workspace catalog manages organization templates. Templates carry no
 * stock, and importing one clones an independent company product.
 */
class OrganizationCatalogTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_organization_admin_can_open_catalog_without_company_membership(): void
    {
        $organization = $this->organization('CAT');
        $admin = $this->user('salesman');
        $this->organizationAdmin($admin, $organization);

        $this->asOrganization($admin, $organization)
            ->get('/workspace/catalog/products')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Workspace/Catalog/Index')
                ->where('organization.id', $organization->id)
                ->where('catalogMode', true)
                ->where('company', null));
    }

    public function test_organization_admin_can_create_template_without_company_or_stock(): void
    {
        $organization = $this->organization('CAT');
        $admin = $this->user('salesman');
        $this->organizationAdmin($admin, $organization);
        $category = Category::create([
            'organization_id' => $organization->id,
            'name' => 'Catalog Category',
        ]);

        $this->asOrganization($admin, $organization)
            ->post('/workspace/catalog/products', [
                'name' => 'Workspace Template',
                'sku' => 'WS-CAT-1',
                'barcode' => 'WS-CAT-BAR-1',
                'category_id' => $category->id,
                'base_unit_id' => 'piece',
                'stock_quantity' => 999,
                'selling_units' => [[
                    'name' => 'Piece',
                    'sale_price' => 120,
                    'quantity' => 1,
                ]],
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $template = ProductTemplate::where('organization_id', $organization->id)
            ->where('sku', 'WS-CAT-1')
            ->firstOrFail();

        $this->assertSame('Catalog Category', $template->category_name);
        $this->assertDatabaseHas('product_template_selling_units', [
            'template_id' => $template->id,
            'sale_price' => 120,
        ]);
        // Templates never create operational products, stock or movements.
        $this->assertDatabaseCount('products', 0);
        $this->assertDatabaseCount('company_product_stock', 0);
    }

    public function test_organization_owner_can_edit_template(): void
    {
        $organization = $this->organization('CAT');
        $owner = $this->user('salesman');
        $this->organizationOwner($owner, $organization);

        $template = $this->template($organization, 'OWNER-CAT-1', 'Owner Template');

        $this->asOrganization($owner, $organization)
            ->put("/workspace/catalog/products/{$template->id}", [
                'name' => 'Owner Template Renamed',
                'sku' => 'OWNER-CAT-2',
                'base_unit_id' => 'piece',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertSame('Owner Template Renamed', $template->fresh()->name);
        $this->assertSame('OWNER-CAT-2', $template->fresh()->sku);
    }

    public function test_organization_member_cannot_manage_catalog(): void
    {
        $organization = $this->organization('CAT');
        $member = $this->user('salesman');
        $member->organizations()->attach($organization->id, [
            'role' => OrganizationRole::Member->value,
            'status' => 'active',
            'joined_at' => now(),
        ]);

        $this->asOrganization($member, $organization)
            ->get('/workspace/catalog/products')
            ->assertForbidden();
    }

    public function test_company_admin_without_organization_admin_cannot_manage_catalog(): void
    {
        $organization = $this->organization('CAT');
        $company = $this->company($organization, 'CATA');
        $companyAdmin = $this->user('salesman');
        $this->member($companyAdmin, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Member);

        $this->asOrganization($companyAdmin, $organization)
            ->get('/workspace/catalog/products')
            ->assertForbidden();
    }

    public function test_template_update_does_not_change_company_products(): void
    {
        $organization = $this->organization('CAT');
        $company = $this->company($organization, 'CATA');
        $admin = $this->user('salesman');
        $this->organizationAdmin($admin, $organization);

        $template = $this->template($organization, 'STOCK-SAFE-1', 'Stock Safe Template');
        $product = app(ProductTemplateService::class)->cloneIntoCompany($template, $company->id);

        $stock = CompanyProductStock::create([
            'company_id' => $company->id,
            'product_id' => $product->id,
            'stock_quantity' => 100,
            'average_cost' => 50,
            'status' => 'in-stock',
        ]);

        $this->asOrganization($admin, $organization)
            ->put("/workspace/catalog/products/{$template->id}", [
                'name' => 'Stock Safe Template Renamed',
                'sku' => 'STOCK-SAFE-2',
                'base_unit_id' => 'piece',
                'stock_quantity' => 999,
                'selling_units' => [[
                    'name' => 'Piece',
                    'sale_price' => 150,
                    'quantity' => 1,
                ]],
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertSame(100.0, (float) $stock->fresh()->stock_quantity);
        $this->assertSame(50.0, (float) $stock->fresh()->average_cost);
        $this->assertSame('Stock Safe Template Renamed', $template->fresh()->name);
        // The imported product is untouched.
        $this->assertSame('Stock Safe Template', $product->fresh()->name);
    }

    public function test_cross_organization_catalog_access_is_rejected(): void
    {
        $organizationA = $this->organization('CATA');
        $organizationB = $this->organization('CATB');
        $adminA = $this->user('salesman');
        $this->organizationAdmin($adminA, $organizationA);

        $templateB = $this->template($organizationB, 'FOREIGN-CAT-1', 'Foreign Template');

        $this->asOrganization($adminA, $organizationA)
            ->get("/workspace/catalog/products/{$templateB->id}")
            ->assertNotFound();

        $this->asOrganization($adminA, $organizationA)
            ->put("/workspace/catalog/products/{$templateB->id}", [
                'name' => 'Hijacked',
                'sku' => 'FOREIGN-CAT-2',
                'base_unit_id' => 'piece',
            ])
            ->assertNotFound();

        $this->asOrganization($adminA, $organizationA)
            ->post("/workspace/catalog/products/{$templateB->id}/archive")
            ->assertNotFound();

        $this->assertSame('Foreign Template', $templateB->fresh()->name);
        $this->assertNull($templateB->fresh()->retired_at);
    }

    public function test_cross_organization_category_assignment_is_rejected(): void
    {
        $organizationA = $this->organization('CATA');
        $organizationB = $this->organization('CATB');
        $adminA = $this->user('salesman');
        $this->organizationAdmin($adminA, $organizationA);

        $categoryB = Category::create([
            'organization_id' => $organizationB->id,
            'name' => 'Foreign Category',
        ]);

        $templateA = $this->template($organizationA, 'LOCAL-CAT-1', 'Local Template');

        $this->asOrganization($adminA, $organizationA)
            ->put("/workspace/catalog/products/{$templateA->id}", [
                'name' => 'Local Template',
                'sku' => 'LOCAL-CAT-1',
                'base_unit_id' => 'piece',
                'category_id' => $categoryB->id,
            ])
            ->assertNotFound();

        $this->assertNull($templateA->fresh()->category_name);
    }

    public function test_organization_admin_can_retire_restore_and_delete_template(): void
    {
        $organization = $this->organization('CAT');
        $admin = $this->user('salesman');
        $this->organizationAdmin($admin, $organization);

        $template = $this->template($organization, 'LIFE-CAT-1', 'Lifecycle Template');

        $this->asOrganization($admin, $organization)
            ->post("/workspace/catalog/products/{$template->id}/archive", ['reason' => 'Discontinued'])
            ->assertRedirect();

        $this->assertNotNull($template->fresh()->retired_at);

        $this->asOrganization($admin, $organization)
            ->post("/workspace/catalog/products/{$template->id}/unarchive", ['reason' => 'Selling again'])
            ->assertRedirect();

        $this->assertNull($template->fresh()->retired_at);

        $this->asOrganization($admin, $organization)
            ->delete("/workspace/catalog/products/{$template->id}", ['reason' => 'Duplicate'])
            ->assertRedirect();

        $this->assertSoftDeleted('product_templates', ['id' => $template->id]);
    }

    public function test_company_erp_does_not_list_templates_until_imported(): void
    {
        $organization = $this->organization('CAT');
        $company = $this->company($organization, 'CATA');
        $admin = $this->user('salesman');
        $this->organizationAdmin($admin, $organization);

        $this->asOrganization($admin, $organization)
            ->post('/workspace/catalog/products', [
                'name' => 'Shared ERP Template',
                'sku' => 'ERP-CAT-1',
                'base_unit_id' => 'piece',
            ])
            ->assertRedirect();

        $companyUser = $this->user('salesman');
        $this->member($companyUser, $company, CompanyRole::Admin);

        // A template is never inventory by itself.
        $this->actingInCompany($companyUser, $company)
            ->get('/inventory')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->has('products', 0));

        $template = ProductTemplate::where('sku', 'ERP-CAT-1')->firstOrFail();

        $this->actingInCompany($companyUser, $company)
            ->postJson('/inventory/catalog', ['product_ids' => [$template->id]])
            ->assertOk();

        $this->actingInCompany($companyUser, $company)
            ->get('/inventory')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('products', 1)
                ->where('products.0.name', 'Shared ERP Template')
                ->where('products.0.stock_quantity', 0)
                ->where('products.0.status', 'out-of-stock'));
    }

    public function test_retired_template_detail_offers_restore(): void
    {
        $organization = $this->organization('CAT');
        $admin = $this->user('salesman');
        $this->organizationAdmin($admin, $organization);

        $template = $this->template($organization, 'RETIRED-1', 'Retired Template');
        $template->forceFill(['retired_at' => now()])->save();

        $this->asOrganization($admin, $organization)
            ->get("/workspace/catalog/products/{$template->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('lifecycle.can_unarchive', true)
                ->where('lifecycle.can_archive', false));
    }

    private function template($organization, string $sku, string $name): ProductTemplate
    {
        return ProductTemplate::create([
            'organization_id' => $organization->id,
            'name' => $name,
            'sku' => $sku,
            'base_unit_id' => 'piece',
        ]);
    }

    private function asOrganization(User $user, $organization): static
    {
        return $this->actingAs($user)->withSession([
            'active_organization_id' => $organization->id,
        ]);
    }
}
