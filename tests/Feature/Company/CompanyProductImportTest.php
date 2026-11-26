<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Product;
use App\Models\ProductTemplate;
use App\Models\ProductTemplateSellingUnit;

/**
 * Importing a catalog template clones a new company-owned product. It never
 * links to the template and never creates stock, cost or history.
 */
class CompanyProductImportTest extends CompanyTestCase
{
    private function template($organization, string $sku = 'CAT-1', string $name = 'Catalog Product'): ProductTemplate
    {
        $template = ProductTemplate::create([
            'organization_id' => $organization->id,
            'name' => $name,
            'sku' => $sku,
            'barcode' => 'CAT-BAR-1',
            'category_name' => 'Suits',
            'base_unit_id' => 'piece',
        ]);

        ProductTemplateSellingUnit::create([
            'template_id' => $template->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 500,
            'is_default' => true,
        ]);

        return $template;
    }

    private function admin($company)
    {
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        return $user;
    }

    public function test_import_clones_a_template_into_the_active_company(): void
    {
        $organization = $this->organization('IMP');
        $company = $this->company($organization, 'IMPCO');
        $user = $this->admin($company);
        $template = $this->template($organization);

        $this->actingInCompany($user, $company)
            ->post('/inventory/catalog', ['product_ids' => [$template->id]])
            ->assertRedirect();

        $product = Product::withoutGlobalScopes()->where('company_id', $company->id)->firstOrFail();

        $this->assertSame($template->id, (int) $product->template_id);
        $this->assertEquals(0.0, (float) $product->stock_quantity);
        $this->assertSame('Catalog Product', $product->name);
        $this->assertDatabaseCount('company_products', 0);
    }

    public function test_importing_twice_does_not_create_a_second_product(): void
    {
        $organization = $this->organization('IMP2');
        $company = $this->company($organization, 'IMP2CO');
        $user = $this->admin($company);
        $template = $this->template($organization, 'CAT-2');

        $this->actingInCompany($user, $company)->post('/inventory/catalog', ['product_ids' => [$template->id]]);
        $this->actingInCompany($user, $company)->post('/inventory/catalog', ['product_ids' => [$template->id]]);

        $this->assertSame(
            1,
            Product::withoutGlobalScopes()->where('company_id', $company->id)->where('template_id', $template->id)->count(),
        );
    }

    public function test_two_companies_import_one_template_independently(): void
    {
        $organization = $this->organization('IMP3');
        $companyA = $this->company($organization, 'IMP3A');
        $companyB = $this->company($organization, 'IMP3B');
        $userA = $this->admin($companyA);
        $template = $this->template($organization, 'CAT-3');

        $this->actingInCompany($userA, $companyA)->post('/inventory/catalog', ['product_ids' => [$template->id]]);
        $this->templates()->cloneIntoCompany($template, $companyB->id);

        $productA = Product::withoutGlobalScopes()->where('company_id', $companyA->id)->firstOrFail();
        $productB = Product::withoutGlobalScopes()->where('company_id', $companyB->id)->firstOrFail();

        $this->assertNotSame($productA->id, $productB->id);

        // Editing A never touches B or the template.
        $productA->forceFill(['name' => 'Renamed By A'])->save();
        $this->assertSame('Catalog Product', $productB->fresh()->name);
        $this->assertSame('Catalog Product', $template->fresh()->name);
    }

    public function test_a_template_from_another_organization_is_not_imported(): void
    {
        $organizationA = $this->organization('IMPA');
        $organizationB = $this->organization('IMPB');
        $company = $this->company($organizationA, 'IMPCOA');
        $user = $this->admin($company);
        $foreignTemplate = $this->template($organizationB, 'FOREIGN-1');

        $this->actingInCompany($user, $company)
            ->post('/inventory/catalog', ['product_ids' => [$foreignTemplate->id]])
            ->assertRedirect();

        $this->assertSame(
            0,
            Product::withoutGlobalScopes()->where('company_id', $company->id)->count(),
        );
    }

    private function templates(): \App\Domains\Products\Services\ProductTemplateService
    {
        return app(\App\Domains\Products\Services\ProductTemplateService::class);
    }

    public function test_import_picker_reports_the_full_template_total_when_paginated(): void
    {
        $organization = $this->organization('PAGE');
        $company = $this->company($organization, 'PAGECO');
        $user = $this->admin($company);

        for ($i = 1; $i <= 11; $i++) {
            $this->template($organization, "PAGE-{$i}", "Template {$i}");
        }

        $this->actingInCompany($user, $company)
            ->get('/inventory/catalog?per_page=10')
            ->assertOk()
            ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
                ->has('products', 10)
                ->where('meta.total', 11)
                ->where('meta.last_page', 2)
                ->where('products.0.already_imported', false));
    }
}
