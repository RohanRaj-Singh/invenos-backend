<?php

namespace Tests\Feature\Contacts;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Inline party creation (M3.1) and Rule 7: a name-only contact is valid so a
 * credit sale can be recorded without forcing an address book entry first.
 */
class InlinePartyCreationTest extends CompanyTestCase
{
    private function admin($company)
    {
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        return $admin;
    }

    public function test_name_only_customer_is_accepted(): void
    {
        $organization = $this->organization('INL');
        $company = $this->company($organization, 'INLCO');
        $admin = $this->admin($company);

        $this->actingInCompany($admin, $company)
            ->postJson('/contacts', [
                'type' => 'person',
                'roles' => ['customer'],
                'name' => 'Name Only Customer',
            ])
            ->assertCreated()
            ->assertJsonPath('contact.name', 'Name Only Customer');

        $contact = Contact::forCompany($company->id)->where('name', 'Name Only Customer')->firstOrFail();
        $this->assertSame('', $contact->phone, 'phone column stays NOT NULL but is empty');
        $this->assertSame(['customer'], $contact->roles);
    }

    public function test_inline_creation_returns_the_record_for_selection(): void
    {
        $organization = $this->organization('INL2');
        $company = $this->company($organization, 'INL2CO');
        $admin = $this->admin($company);

        $response = $this->actingInCompany($admin, $company)->postJson('/contacts', [
            'type' => 'person',
            'roles' => ['supplier'],
            'name' => 'Inline Supplier',
            'phone' => '03004444444',
        ]);

        $response->assertCreated();
        $this->assertIsInt($response->json('contact.id'));
        $this->assertSame(['supplier'], $response->json('contact.roles'));
    }

    public function test_inline_creation_is_company_scoped(): void
    {
        $organization = $this->organization('INL3');
        $companyA = $this->company($organization, 'INL3A');
        $companyB = $this->company($organization, 'INL3B');
        $admin = $this->user();
        $this->member($admin, $companyA, CompanyRole::Admin);
        $this->member($admin, $companyB, CompanyRole::Admin);

        $this->actingInCompany($admin, $companyA)->postJson('/contacts', [
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Scoped Customer',
        ])->assertCreated();

        $this->assertSame(1, Contact::forCompany($companyA->id)->where('name', 'Scoped Customer')->count());
        $this->assertSame(0, Contact::forCompany($companyB->id)->where('name', 'Scoped Customer')->count());
    }

    public function test_a_salesman_cannot_create_a_contact_inline(): void
    {
        $organization = $this->organization('INL4');
        $company = $this->company($organization, 'INL4CO');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);

        // Route middleware requires contacts.create, which salesmen lack.
        $this->actingInCompany($salesman, $company)
            ->postJson('/contacts', [
                'type' => 'person',
                'roles' => ['customer'],
                'name' => 'Should Not Exist',
            ])
            ->assertForbidden();

        $this->assertSame(0, Contact::forCompany($company->id)->where('name', 'Should Not Exist')->count());
    }

    public function test_inline_product_creation_does_not_move_stock(): void
    {
        $organization = $this->organization('INL5');
        $company = $this->company($organization, 'INL5CO');
        $admin = $this->admin($company);

        $response = $this->actingInCompany($admin, $company)->postJson('/inventory', [
            'name' => 'Inline Product',
            'sku' => 'INL-' . uniqid(),
            'base_unit_id' => 'piece',
        ]);

        $response->assertCreated();
        $this->assertSame(0.0, (float) $response->json('product.stock_quantity'));

        // Rule 10: creating a product must never create stock or a movement.
        $sku = $response->json('product.sku');
        $product = \App\Models\Product::forCompany($company->id)->where('sku', $sku)->firstOrFail();
        $this->assertSame(0.0, (float) $product->stock_quantity);
        $this->assertSame(0, \App\Models\InventoryTransaction::where('product_id', $product->id)->count());
        $this->assertNotEmpty($response->json('product.selling_units'), 'a default selling unit is synthesised');
    }

    public function test_inline_product_creation_requires_products_edit(): void
    {
        $organization = $this->organization('INL6');
        $company = $this->company($organization, 'INL6CO');
        $salesman = $this->user('salesman');
        $this->member($salesman, $company, CompanyRole::Salesman);

        $this->actingInCompany($salesman, $company)
            ->postJson('/inventory', [
                'name' => 'Forbidden Product',
                'sku' => 'FRB-' . uniqid(),
                'base_unit_id' => 'piece',
            ])
            ->assertForbidden();
    }
}
