<?php

namespace Tests\Feature\Products;

use App\Domains\Products\Services\ProductPublishService;
use App\Domains\Products\Services\ProductTemplateService;
use App\Models\Product;
use App\Models\ProductTemplate;
use App\Models\ProductTemplatePackaging;
use App\Models\ProductTemplateSellingUnit;
use App\Models\ProductUnit;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Import means clone. Publishing means copy. Neither creates a live link.
 */
class TemplateClonePublishTest extends CompanyTestCase
{
    private function templates(): ProductTemplateService
    {
        return app(ProductTemplateService::class);
    }

    private function publish(): ProductPublishService
    {
        return app(ProductPublishService::class);
    }

    /** Establish the organization context the permission check reads. */
    private function asOrganizationAdmin($user, \App\Models\Organization $organization)
    {
        app(\App\Domains\Organization\OrganizationContext::class)
            ->set($organization, collect([$organization]), \App\Domains\Organization\Enums\OrganizationRole::Admin);

        return $user;
    }

    private function template(array $attributes = []): ProductTemplate
    {
        static $n = 0;
        $n++;

        return ProductTemplate::create(array_merge([
            'organization_id' => $this->organization('TPLT' . $n)->id,
            'name' => 'Premium Cotton Suit ' . $n,
            'sku' => 'TPL-' . $n,
            'base_unit_id' => 'piece',
        ], $attributes));
    }

    private function product(ProductTemplate $template, array $attributes = []): Product
    {
        static $m = 0;
        $m++;

        return Product::create(array_merge([
            'organization_id' => $template->organization_id,
            'name' => 'Company Product ' . $m,
            'sku' => 'CP-' . $m,
            'base_unit_id' => 'piece',
        ], $attributes));
    }

    public function test_clone_creates_an_independent_product_with_units_and_packaging(): void
    {
        $organization = $this->organization('CLONE');
        $company = $this->company($organization, 'CLONECO');

        $template = ProductTemplate::create([
            'organization_id' => $organization->id,
            'name' => 'Cloned Template',
            'sku' => 'CLONE-1',
            'barcode' => 'CLONE-BAR',
            'base_unit_id' => 'piece',
        ]);

        ProductTemplateSellingUnit::create([
            'template_id' => $template->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 120,
            'is_default' => true,
        ]);

        $container = ProductUnit::firstOrCreate(['name' => 'Box']);
        $contains = ProductUnit::firstOrCreate(['name' => 'Piece']);

        ProductTemplatePackaging::create([
            'template_id' => $template->id,
            'container_unit_id' => $container->id,
            'contains_unit_id' => $contains->id,
            'quantity' => 12,
            'level' => 1,
        ]);

        $product = $this->templates()->cloneIntoCompany($template, $company->id);

        $this->assertSame($company->id, (int) $product->company_id);
        $this->assertSame($template->id, (int) $product->template_id);
        $this->assertSame('Cloned Template', $product->name);
        $this->assertEquals(0.0, (float) $product->stock_quantity);
        $this->assertNull($product->average_cost);

        // Units were deep-copied onto the new product, not shared.
        $unit = SellingUnit::where('product_id', $product->id)->firstOrFail();
        $this->assertSame(1, SellingUnit::where('product_id', $product->id)->count());
        $this->assertEquals(120.0, (float) $unit->sale_price);
        $this->assertSame(1, ProductTemplateSellingUnit::where('template_id', $template->id)->count());

        // Packaging was copied onto the new product.
        $this->assertDatabaseHas('product_packaging', [
            'product_id' => $product->id,
            'container_unit_id' => $container->id,
            'quantity' => 12,
        ]);
    }

    public function test_importing_the_same_template_twice_returns_the_same_product(): void
    {
        $organization = $this->organization('IDEMP');
        $company = $this->company($organization, 'IDEMPCO');
        $template = ProductTemplate::create([
            'organization_id' => $organization->id,
            'name' => 'Idempotent',
            'sku' => 'IDEMP-1',
            'base_unit_id' => 'piece',
        ]);

        $first = $this->templates()->cloneIntoCompany($template, $company->id);
        $second = $this->templates()->cloneIntoCompany($template, $company->id);

        $this->assertSame($first->id, $second->id);
        $this->assertSame(1, Product::withoutGlobalScopes()->where('template_id', $template->id)->count());
    }

    public function test_two_companies_importing_one_template_get_separate_products(): void
    {
        $organization = $this->organization('TWOC');
        $companyA = $this->company($organization, 'TWOA');
        $companyB = $this->company($organization, 'TWOB');
        $template = ProductTemplate::create([
            'organization_id' => $organization->id,
            'name' => 'Shared Template',
            'sku' => 'TWO-1',
            'base_unit_id' => 'piece',
        ]);

        $a = $this->templates()->cloneIntoCompany($template, $companyA->id);
        $b = $this->templates()->cloneIntoCompany($template, $companyB->id);

        $this->assertNotSame($a->id, $b->id);

        // Editing one company's product leaves the other and the template alone.
        $a->forceFill(['name' => 'Edited By A'])->save();
        $this->assertSame('Shared Template', $b->fresh()->name);
        $this->assertSame('Shared Template', $template->fresh()->name);
    }

    public function test_publishing_a_product_creates_a_template_snapshot(): void
    {
        $organization = $this->organization('PUB');
        $company = $this->company($organization, 'PUBCO');
        $admin = $this->user();
        $this->member($admin, $company, \App\Domains\Company\Enums\CompanyRole::Admin, organizationRole: \App\Domains\Organization\Enums\OrganizationRole::Admin);
        $this->asOrganizationAdmin($admin, $organization);

        $product = $this->product($this->template(), [
            'organization_id' => $organization->id,
            'name' => 'Unique Publishable',
            'sku' => 'PUB-UNIQUE-1',
            'barcode' => 'PUB-BAR-1',
            'stock_quantity' => 9,
            'average_cost' => 42,
        ]);

        $template = $this->publish()->publishOnCreate($product, $admin);

        $this->assertNotNull($template);
        $this->assertSame('Unique Publishable', $template->name);
        $this->assertSame($product->id, (int) $template->source_product_id);

        // Rule 7: operational data is never published.
        $columns = \Illuminate\Support\Facades\Schema::getColumnListing('product_templates');
        $this->assertNotContains('stock_quantity', $columns);
        $this->assertNotContains('average_cost', $columns);

        // The product now references the template for provenance only.
        $this->assertSame($template->id, (int) $product->fresh()->template_id);
    }

    public function test_a_strong_match_links_the_existing_template_and_creates_no_duplicate(): void
    {
        $organization = $this->organization('STRONG');
        $company = $this->company($organization, 'STRONGCO');
        $admin = $this->user();
        $this->member($admin, $company, \App\Domains\Company\Enums\CompanyRole::Admin, organizationRole: \App\Domains\Organization\Enums\OrganizationRole::Admin);
        $this->asOrganizationAdmin($admin, $organization);

        $existing = ProductTemplate::create([
            'organization_id' => $organization->id,
            'name' => 'Existing Suit',
            'sku' => 'SAME-STRONG-SKU',
            'base_unit_id' => 'piece',
        ]);

        $product = $this->product($existing, [
            'organization_id' => $organization->id,
            'name' => 'Some Other Name',
            'sku' => 'SAME-STRONG-SKU',
        ]);

        $created = $this->publish()->publishOnCreate($product, $admin);

        $this->assertNull($created);
        $this->assertSame(1, ProductTemplate::withoutGlobalScope('organization')->where('organization_id', $organization->id)->count());
        $this->assertSame($existing->id, (int) $product->fresh()->template_id);
    }

    public function test_a_name_match_records_a_suggestion_and_creates_no_duplicate(): void
    {
        $organization = $this->organization('NAME');
        $company = $this->company($organization, 'NAMECO');
        $admin = $this->user();
        $this->member($admin, $company, \App\Domains\Company\Enums\CompanyRole::Admin, organizationRole: \App\Domains\Organization\Enums\OrganizationRole::Admin);
        $this->asOrganizationAdmin($admin, $organization);

        $existing = ProductTemplate::create([
            'organization_id' => $organization->id,
            'name' => 'Premium Cotton Suit',
            'sku' => 'NAMETPL-1',
            'category_name' => 'Suits',
            'base_unit_id' => 'piece',
        ]);

        $product = $this->product($existing, [
            'organization_id' => $organization->id,
            'name' => 'premium   cotton suit!',
            'sku' => 'NAMEPROD-1',
        ]);

        $created = $this->publish()->publishOnCreate($product, $admin);

        $this->assertNull($created);
        // No duplicate template.
        $this->assertSame(1, ProductTemplate::withoutGlobalScope('organization')->where('organization_id', $organization->id)->count());

        // A suggestion is recorded for a human, never auto-merged.
        $this->assertDatabaseHas('template_publish_suggestions', [
            'product_id' => $product->id,
            'template_id' => $existing->id,
            'status' => 'pending',
        ]);
    }

    public function test_without_publish_permission_no_template_is_created(): void
    {
        $organization = $this->organization('NOPERM');
        $company = $this->company($organization, 'NOPERMCO');
        $cashier = $this->user('salesman');
        $this->member($cashier, $company, \App\Domains\Company\Enums\CompanyRole::Cashier);

        $product = $this->product($this->template(), [
            'organization_id' => $organization->id,
            'name' => 'No Permission Product',
            'sku' => 'NOPERM-1',
        ]);

        $this->assertNull($this->publish()->publishOnCreate($product, $cashier));
        $this->assertSame(0, ProductTemplate::withoutGlobalScope('organization')->where('organization_id', $organization->id)->count());
    }

    public function test_editing_a_template_does_not_change_imported_products(): void
    {
        $organization = $this->organization('NOFLOW');
        $company = $this->company($organization, 'NOFLOWCO');
        $template = ProductTemplate::create([
            'organization_id' => $organization->id,
            'name' => 'Original',
            'sku' => 'NOFLOW-1',
            'base_unit_id' => 'piece',
        ]);

        $product = $this->templates()->cloneIntoCompany($template, $company->id);

        // Rule 6.
        $template->forceFill(['name' => 'Renamed Template'])->save();

        $this->assertSame('Original', $product->fresh()->name);
    }
}
