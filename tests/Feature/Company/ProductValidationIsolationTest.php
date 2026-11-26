<?php

namespace Tests\Feature\Company;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Organization\Enums\OrganizationRole;
use App\Models\Product;

class ProductValidationIsolationTest extends CompanyTestCase
{
    public function test_barcode_validation_is_company_scoped(): void
    {
        $organizationA = $this->organization('BARA');
        $organizationB = $this->organization('BARB');
        $companyA = $this->company($organizationA, 'BARA');
        $companyB = $this->company($organizationB, 'BARB');

        $userB = $this->user('salesman');
        $this->member($userB, $companyB, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $existing = Product::create([
            'organization_id' => $organizationA->id,
            'name' => 'Barcode Product A',
            'sku' => 'BARCODE-A-1',
            'barcode' => 'BARCODE-SHARED-1',
            'base_unit_id' => 'piece',
        ]);
        $existing->forceFill(['company_id' => $companyA->id])->save();

        $this->actingInCompany($userB, $companyB)
            ->post('/inventory', [
                'name' => 'Barcode Product B',
                'sku' => 'BARCODE-B-1',
                'barcode' => 'BARCODE-SHARED-1',
                'base_unit_id' => 'piece',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('products', [
            'company_id' => $companyB->id,
            'sku' => 'BARCODE-B-1',
            'barcode' => 'BARCODE-SHARED-1',
        ]);
    }

    public function test_archived_sku_is_treated_as_taken_in_the_same_company(): void
    {
        $organization = $this->organization('ARCH');
        $company = $this->company($organization, 'ARCH');
        $user = $this->user('salesman');
        $this->member($user, $company, CompanyRole::Admin, organizationRole: OrganizationRole::Admin);

        $archived = Product::create([
            'organization_id' => $organization->id,
            'name' => 'Archived SKU Product',
            'sku' => 'ARCHIVED-SKU-1',
            'base_unit_id' => 'piece',
        ]);
        $archived->forceFill(['company_id' => $company->id])->save();

        $this->actingInCompany($user, $company)
            ->post("/inventory/product/{$archived->id}/archive", ['reason' => 'Archived for SKU test'])
            ->assertRedirect();

        $this->actingInCompany($user, $company)
            ->post('/inventory', [
                'name' => 'New Product With Archived SKU',
                'sku' => 'ARCHIVED-SKU-1',
                'base_unit_id' => 'piece',
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('products', [
            'company_id' => $company->id,
            'sku' => 'ARCHIVED-SKU-1-1',
        ]);
    }
}
