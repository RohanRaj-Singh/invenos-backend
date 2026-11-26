<?php

namespace Tests\Feature\Products;

use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class ProductImportControllerTest extends CompanyTestCase
{
    use RefreshDatabase;

    public function test_wizard_index_requires_catalog_management(): void
    {
        $organization = $this->organization('IMPORT');
        $company = $this->company($organization, 'IMPORTA');

        $cashier = $this->user();
        $this->member($cashier, $company, CompanyRole::Cashier, organizationRole: OrganizationRole::Member);

        $this->actingInCompany($cashier, $company)
            ->get('/inventory/import')
            ->assertForbidden();

        $manager = $this->user();
        $this->member($manager, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $this->actingInCompany($manager, $company)
            ->get('/inventory/import')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('inventory/import/Index')
                ->has('fields'));
    }

    public function test_upload_rejects_unsupported_files(): void
    {
        [$company, $user] = $this->scenario();

        $this->actingInCompany($user, $company)
            ->post('/inventory/import/upload', [
                'file' => UploadedFile::fake()->create('notes.pdf', 4, 'application/pdf'),
            ])
            ->assertSessionHasErrors('file');
    }

    public function test_upload_validates_and_advances_to_preview(): void
    {
        [$company, $user] = $this->scenario();

        $csv = "Product Name,SKU,Selling Price\nGreen Tea,GT-1,150\n";

        $response = $this->actingInCompany($user, $company)
            ->post('/inventory/import/upload', [
                'file' => UploadedFile::fake()->createWithContent('products.csv', $csv),
            ]);

        $response->assertRedirect();
        $this->assertStringContainsString('/inventory/import/', (string) $response->headers->get('Location'));

        $this->actingInCompany($user, $company)
            ->get($response->headers->get('Location'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('inventory/import/Preview')
                ->where('totals.rows', 1)
                ->where('totals.valid', 1));
    }

    public function test_preview_requires_a_live_session_token(): void
    {
        [$company, $user] = $this->scenario();

        $this->actingInCompany($user, $company)
            ->get('/inventory/import/not-a-real-token/preview')
            ->assertSessionHasErrors('file');
    }

    public function test_confirm_imports_into_the_acting_company_only(): void
    {
        $organization = $this->organization('IMPORT');
        $companyA = $this->company($organization, 'IMPORTA');
        $companyB = $this->company($organization, 'IMPORTB');
        $user = $this->user();
        $this->member($user, $companyA, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);
        $this->member($user, $companyB, CompanyRole::Admin);

        $csv = "Product Name,SKU\nScoped Tea,SCT-1\n";

        $upload = $this->actingInCompany($user, $companyA)
            ->post('/inventory/import/upload', [
                'file' => UploadedFile::fake()->createWithContent('scoped.csv', $csv),
            ]);

        $location = (string) $upload->headers->get('Location');
        $token = basename(dirname($location));

        $this->actingInCompany($user, $companyA)
            ->post("/inventory/import/{$token}/confirm", ['skip_rows' => []])
            ->assertRedirect();

        $product = Product::where('sku', 'SCT-1')->firstOrFail();

        // The imported product is owned by the acting company only.
        $this->assertSame($companyA->id, (int) $product->fresh()->company_id);
        $this->assertSame(0, Product::withoutGlobalScopes()->where('company_id', $companyB->id)->count());
    }

    public function test_import_template_matches_the_importable_fields(): void
    {
        [$company, $user] = $this->scenario();

        $response = $this->actingInCompany($user, $company)->get('/inventory/import-template.csv');

        $response->assertOk();
        $content = $response->streamedContent();

        $this->assertStringContainsString('Name', $content);
        $this->assertStringContainsString('SKU', $content);
        $this->assertStringContainsString('Opening Stock', $content);
    }

    private function scenario(): array
    {
        $organization = $this->organization('IMPORT');
        $company = $this->company($organization, 'IMPORTA');
        $user = $this->user();
        $this->member($user, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        app(CompanyContext::class)->clear();

        return [$company, $user];
    }
}
