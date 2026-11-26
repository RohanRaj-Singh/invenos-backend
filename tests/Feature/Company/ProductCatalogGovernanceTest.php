<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Domains\Products\Services\ProductTemplateService;
use App\Models\ProductTemplate;

/**
 * The organization catalog holds reusable templates and is governed by the
 * organization catalog permission. Editing a template never changes a company
 * product imported from it.
 */
class ProductCatalogGovernanceTest extends CompanyTestCase
{
    private function orgAdmin($organization)
    {
        $user = $this->user('salesman');
        $this->organizationAdmin($user, $organization);

        return $user;
    }

    private function actingInOrganization($user, $organization)
    {
        return $this->actingAs($user)->withSession(['active_organization_id' => $organization->id]);
    }

    private function template($organization, string $sku = 'TPL-1'): ProductTemplate
    {
        return ProductTemplate::create([
            'organization_id' => $organization->id,
            'name' => 'Catalog Template',
            'sku' => $sku,
            'base_unit_id' => 'piece',
        ]);
    }

    public function test_organization_admin_can_open_and_create_templates(): void
    {
        $organization = $this->organization('GOV');
        $admin = $this->orgAdmin($organization);

        $this->actingInOrganization($admin, $organization)
            ->get('/workspace/catalog/products')
            ->assertOk();

        $this->actingInOrganization($admin, $organization)
            ->post('/workspace/catalog/products', [
                'name' => 'New Template',
                'sku' => 'NEW-TPL-1',
                'base_unit_id' => 'piece',
                'selling_units' => [[
                    'name' => 'Piece',
                    'quantity' => 1,
                    'sale_price' => 500,
                ]],
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('product_templates', [
            'organization_id' => $organization->id,
            'sku' => 'NEW-TPL-1',
        ]);
    }

    public function test_a_plain_organization_member_cannot_open_the_catalog(): void
    {
        $organization = $this->organization('GOV2');
        $company = $this->company($organization, 'GOV2CO');
        $member = $this->user('salesman');
        $this->member($member, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Member);

        $this->actingInOrganization($member, $organization)
            ->get('/workspace/catalog/products')
            ->assertForbidden();
    }

    public function test_a_platform_admin_without_organization_permission_is_denied(): void
    {
        $organization = $this->organization('GOV3');
        $platformAdmin = $this->user('admin'); // platform admin, not an organization member

        $this->actingInOrganization($platformAdmin, $organization)
            ->get('/workspace/catalog/products')
            ->assertRedirect();
    }

    public function test_updating_a_template_never_changes_imported_products(): void
    {
        $organization = $this->organization('GOV4');
        $company = $this->company($organization, 'GOV4CO');
        $admin = $this->orgAdmin($organization);

        $template = $this->template($organization);
        $product = app(ProductTemplateService::class)->cloneIntoCompany($template, $company->id);

        $this->actingInOrganization($admin, $organization)
            ->put("/workspace/catalog/products/{$template->id}", [
                'name' => 'Renamed Template',
                'sku' => 'TPL-1',
                'base_unit_id' => 'piece',
                'selling_units' => [[
                    'name' => 'Piece',
                    'quantity' => 1,
                    'sale_price' => 999,
                ]],
            ])
            ->assertRedirect();

        $this->assertSame('Renamed Template', $template->fresh()->name);
        $this->assertSame('Catalog Template', $product->fresh()->name);
    }

    public function test_templates_are_scoped_to_their_organization(): void
    {
        $organizationA = $this->organization('GOVA');
        $organizationB = $this->organization('GOVB');
        $adminB = $this->orgAdmin($organizationB);

        $template = $this->template($organizationA);

        $this->actingInOrganization($adminB, $organizationB)
            ->get("/workspace/catalog/products/{$template->id}")
            ->assertNotFound();

        $this->actingInOrganization($adminB, $organizationB)
            ->put("/workspace/catalog/products/{$template->id}", [
                'name' => 'Hijack',
                'sku' => 'HIJACK',
                'base_unit_id' => 'piece',
            ])
            ->assertNotFound();

        $this->assertSame('Catalog Template', $template->fresh()->name);
    }

    public function test_retiring_a_template_leaves_imported_products_untouched(): void
    {
        $organization = $this->organization('GOV5');
        $company = $this->company($organization, 'GOV5CO');
        $admin = $this->orgAdmin($organization);

        $template = $this->template($organization);
        $product = app(ProductTemplateService::class)->cloneIntoCompany($template, $company->id);

        $this->actingInOrganization($admin, $organization)
            ->post("/workspace/catalog/products/{$template->id}/archive")
            ->assertRedirect();

        $this->assertNotNull($template->fresh()->retired_at);
        $this->assertNull($product->fresh()->archived_at);
        $this->assertSame('Catalog Template', $product->fresh()->name);
    }

    public function test_company_admin_with_products_edit_can_manage_company_products(): void
    {
        $organization = $this->organization('GOVPERM');
        $company = $this->company($organization, 'GOVPERMCO');
        $companyAdmin = $this->user();
        $this->member($companyAdmin, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Member);

        $this->actingInCompany($companyAdmin, $company)
            ->post('/inventory', [
                'name' => 'Company Admin Product',
                'sku' => 'CA-PERM-1',
                'base_unit_id' => 'piece',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('products', [
            'company_id' => $company->id,
            'sku' => 'CA-PERM-1',
        ]);

        // The import wizard is gated by the same company product permission now.
        $this->actingInCompany($companyAdmin, $company)
            ->get('/inventory/import')
            ->assertOk();
    }
}
