<?php

namespace Tests\Feature\Contacts;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Contact;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Runtime customer creation from the till.
 *
 * A cashier must not be able to file the same person twice, however the phone
 * number was typed. There is deliberately no unique index: existing contacts
 * already share a phone number within a company, so a constraint would refuse
 * to migrate. The guard runs at creation time instead.
 */
class DuplicateContactTest extends CompanyTestCase
{
    private function setUpCompany(): array
    {
        $organization = $this->organization('DUP');
        $company = $this->company($organization, 'DUPCO');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        return [$company, $admin];
    }

    private function createContact($admin, $company, array $extra = []): \Illuminate\Testing\TestResponse
    {
        return $this->actingInCompany($admin, $company)
            ->postJson('/contacts', array_merge([
                'type' => 'person',
                'roles' => ['customer'],
                'name' => 'Duplicate Test',
            ], $extra));
    }

    public function test_the_same_phone_in_a_different_format_returns_the_existing_contact(): void
    {
        [$company, $admin] = $this->setUpCompany();

        Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Original Customer',
            'phone' => '03001234567',
            'phone_normalized' => '3001234567',
        ]);

        // Same subscriber, typed differently at the till.
        $response = $this->createContact($admin, $company, [
            'name' => 'Someone New',
            'phone' => '+92 300 1234567',
        ]);

        $response->assertOk();

        $this->assertSame(1, Contact::where('company_id', $company->id)->count());
        $this->assertSame(
            'Original Customer',
            Contact::where('company_id', $company->id)->first()->name,
            'the existing record is returned rather than a second one created',
        );
    }

    public function test_the_response_flags_that_an_existing_contact_was_used(): void
    {
        [$company, $admin] = $this->setUpCompany();

        Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Original Customer',
            'phone' => '03001234567',
            'phone_normalized' => '3001234567',
        ]);

        $response = $this->createContact($admin, $company, [
            'name' => 'Someone New',
            'phone' => '0300 1234567',
        ]);

        $response->assertOk()
            ->assertJsonPath('duplicate', true)
            ->assertJsonPath('contact.name', 'Original Customer');
    }

    public function test_a_new_phone_creates_a_new_contact(): void
    {
        [$company, $admin] = $this->setUpCompany();

        Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'First Customer',
            'phone' => '03001234567',
            'phone_normalized' => '3001234567',
        ]);

        $response = $this->createContact($admin, $company, [
            'name' => 'Second Customer',
            'phone' => '03007654321',
        ]);

        $response->assertCreated()->assertJsonPath('duplicate', false);

        $this->assertSame(2, Contact::where('company_id', $company->id)->count());
    }

    public function test_a_name_only_customer_is_never_treated_as_a_duplicate(): void
    {
        [$company, $admin] = $this->setUpCompany();

        // Two walk-in style customers with no phone at all are legitimate.
        $this->createContact($admin, $company, ['name' => 'Name Only One', 'phone' => '']);
        $this->createContact($admin, $company, ['name' => 'Name Only Two', 'phone' => '']);

        $this->assertSame(2, Contact::where('company_id', $company->id)->count());
    }

    public function test_the_same_phone_in_another_company_is_a_separate_person(): void
    {
        [$company, $admin] = $this->setUpCompany();

        $otherOrganization = $this->organization('DUP2');
        $otherCompany = $this->company($otherOrganization, 'DUP2CO');
        $otherAdmin = $this->user();
        $this->member($otherAdmin, $otherCompany, CompanyRole::Admin);

        Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Company One Customer',
            'phone' => '03001234567',
            'phone_normalized' => '3001234567',
        ]);

        $this->createContact($otherAdmin, $otherCompany, [
            'name' => 'Company Two Customer',
            'phone' => '03001234567',
        ])->assertCreated();

        // Contact carries a global company scope, so the counts are read from
        // the table directly to see both rows regardless of the acting session.
        $counts = DB::table('contacts')->groupBy('company_id')->selectRaw('company_id, COUNT(*) as n')->pluck('n', 'company_id');

        $this->assertSame(1, (int) ($counts[$company->id] ?? 0));
        $this->assertSame(1, (int) ($counts[$otherCompany->id] ?? 0));
    }

    public function test_a_supplier_and_a_customer_may_share_a_phone(): void
    {
        // The same person can be both: a shared household phone is not a
        // duplicate. The unique key is scoped by the contact's primary role.
        [$company, $admin] = $this->setUpCompany();

        $this->createContact($admin, $company, [
            'name' => 'The Customer',
            'roles' => ['customer'],
            'phone' => '03001234567',
        ])->assertCreated();

        $this->createContact($admin, $company, [
            'name' => 'The Supplier',
            'roles' => ['supplier'],
            'phone' => '03001234567',
        ])->assertCreated();

        $roles = DB::table('contacts')
            ->where('company_id', $company->id)
            ->pluck('roles')
            ->map(fn ($r) => json_decode($r, true)[0])
            ->sort()
            ->values();

        $this->assertSame(['customer', 'supplier'], $roles->all());
    }

    public function test_a_soft_deleted_contact_is_restored_rather_than_duplicated(): void
    {
        [$company, $admin] = $this->setUpCompany();

        $original = Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Deleted Then Back',
            'phone' => '03001234567',
            'phone_normalized' => '3001234567',
        ]);
        $original->delete();

        $this->createContact($admin, $company, [
            'name' => 'Deleted Then Back',
            'phone' => '03001234567',
        ])->assertOk();

        // The index refuses a second row, so the original comes back.
        $this->assertSame(1, DB::table('contacts')->where('company_id', $company->id)->count());
        $this->assertNull(DB::table('contacts')->where('company_id', $company->id)->value('deleted_at'));
    }

    public function test_a_created_contact_stores_its_normalised_phone(): void
    {
        [$company, $admin] = $this->setUpCompany();

        $this->createContact($admin, $company, [
            'name' => 'Normalised Customer',
            'phone' => '+92 300 1234567',
        ])->assertCreated();

        $this->assertSame(
            '3001234567',
            DB::table('contacts')->where('company_id', $company->id)->value('phone_normalized'),
        );
    }
}
