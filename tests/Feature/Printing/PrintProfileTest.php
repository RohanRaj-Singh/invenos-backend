<?php

namespace Tests\Feature\Printing;

use App\Domains\Printing\DocumentRenderService;
use App\Domains\Printing\DocumentTypes;
use App\Domains\Printing\PaperFormats;
use App\Domains\Printing\PrintProfileService;
use App\Models\Company;
use App\Models\PrintProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Print profiles: CRUD, defaults, validation and company isolation.
 */
class PrintProfileTest extends TestCase
{
    use RefreshDatabase;

    private Company $company;
    private User $admin;
    private PrintProfileService $service;

    protected function setUp(): void
    {
        parent::setUp();

        $this->company = Company::create(['name' => 'Print Co', 'code' => 'PRINT', 'status' => 'active', 'organization_id' => 1]);
        $this->admin = User::create(['name' => 'Admin', 'username' => 'print-admin', 'email' => 'print@test.local', 'password' => 'password', 'role' => 'admin', 'active' => true]);
        $this->service = app(PrintProfileService::class);
    }

    private function attributes(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Standard Invoice',
            'document_type' => 'sale-invoice',
            'paper_format' => 'a4',
            'layout' => 'classic',
            'is_default' => false,
        ], $overrides);
    }

    public function test_a_profile_can_be_created_and_is_company_scoped(): void
    {
        $profile = $this->service->create($this->company, $this->attributes());

        $this->assertSame($this->company->id, $profile->company_id);
        $this->assertSame('Standard Invoice', $profile->name);
        $this->assertSame('sale-invoice', $profile->document_type);
        $this->assertSame('a4', $profile->paper_format);
        $this->assertFalse($profile->is_default);
    }

    public function test_a_profile_can_be_made_the_default_for_its_document_type(): void
    {
        $first = $this->service->create($this->company, $this->attributes(['name' => 'First']));
        $second = $this->service->create($this->company, $this->attributes(['name' => 'Second']));

        $this->service->set_default($this->company, $second);

        $this->assertFalse($first->fresh()->is_default);
        $this->assertTrue($second->fresh()->is_default);

        // Setting the first as default unsets the second: one default per type.
        $this->service->set_default($this->company, $first);
        $this->assertTrue($first->fresh()->is_default);
        $this->assertFalse($second->fresh()->is_default);
    }

    public function test_each_document_type_has_its_own_default(): void
    {
        $invoice = $this->service->create($this->company, $this->attributes());
        $return = $this->service->create($this->company, $this->attributes([
            'name' => 'Return Default',
            'document_type' => 'sale-return',
        ]));

        $this->service->set_default($this->company, $invoice);
        $this->service->set_default($this->company, $return);

        $this->assertTrue($invoice->fresh()->is_default);
        $this->assertTrue($return->fresh()->is_default, 'a return default does not unset the invoice default');
    }

    public function test_a_profile_is_duplicated_with_its_configuration_but_not_its_default(): void
    {
        $profile = $this->service->create($this->company, $this->attributes(['is_default' => true]), [
            'visibility' => ['show_item_sku' => true],
        ]);

        $copy = $this->service->duplicate($profile, 'Working Copy');

        $this->assertNotSame($profile->id, $copy->id);
        $this->assertSame('Working Copy', $copy->name);
        $this->assertFalse($copy->is_default, 'a copy does not steal the default');
        $this->assertTrue($copy->configFor('sale-invoice')['visibility']['show_item_sku']);
    }

    public function test_deleting_the_default_promotes_another_profile(): void
    {
        $first = $this->service->create($this->company, $this->attributes(['name' => 'First', 'is_default' => true]));
        $second = $this->service->create($this->company, $this->attributes(['name' => 'Second']));

        $this->service->delete($first);

        $this->assertNull(PrintProfile::find($first->id));
        $this->assertTrue($second->fresh()->is_default, 'the company still has a default after deletion');
    }

    public function test_an_unknown_document_type_is_rejected(): void
    {
        $this->expectException(\Illuminate\Validation\ValidationException::class);

        $this->service->create($this->company, $this->attributes(['document_type' => 'quotation']));
    }

    public function test_a_document_type_cannot_use_a_format_it_does_not_support(): void
    {
        $this->expectException(\Illuminate\Validation\ValidationException::class);

        // A Sales Return is a sheet document; it has no thermal paper.
        $this->service->create($this->company, $this->attributes([
            'document_type' => 'sale-return',
            'paper_format' => 'thermal-80',
            'layout' => 'classic',
        ]));
    }

    public function test_a_document_type_cannot_use_a_layout_it_does_not_support(): void
    {
        $this->expectException(\Illuminate\Validation\ValidationException::class);

        $this->service->create($this->company, $this->attributes([
            'document_type' => 'sale-return',
            'layout' => 'thermal',
        ]));
    }

    public function test_custom_paper_dimensions_are_bounded(): void
    {
        $this->expectException(\Illuminate\Validation\ValidationException::class);

        $this->service->create($this->company, $this->attributes([
            'paper_format' => 'custom',
            'custom_width_mm' => 5,
        ]));
    }

    public function test_custom_dimensions_are_rejected_for_a_named_format(): void
    {
        $profile = $this->service->create($this->company, $this->attributes([
            'paper_format' => 'a4',
            'custom_width_mm' => 120,
            'custom_height_mm' => 200,
        ]));

        // A4's dimensions come from the registry; a client cannot redefine them.
        $this->assertNull($profile->custom_width_mm);
        $this->assertNull($profile->custom_height_mm);
    }

    public function test_legacy_thermal_aliases_keep_their_width_but_are_not_separate_options(): void
    {
        $this->assertSame('thermal-58', PaperFormats::canonicalId('thermal-2in'));
        $this->assertSame('thermal-80', PaperFormats::canonicalId('thermal-3in'));
        $this->assertEqualsWithDelta(58.0, PaperFormats::find('thermal-2in')['widthMm'], 0.01);
        $this->assertEqualsWithDelta(80.0, PaperFormats::find('thermal-3in')['widthMm'], 0.01);

        // Legacy ids remain accepted where their canonical width is supported.
        $this->assertTrue(DocumentTypes::supportsFormat('sale-invoice', 'thermal-2in'));
        $this->assertTrue(DocumentTypes::supportsFormat('payment-receipt', 'thermal-3in'));
        $this->assertFalse(DocumentTypes::supportsFormat('sale-return', 'thermal-2in'));

        // The selector's source list has one entry per physical width.
        $this->assertNotContains('thermal-2in', DocumentTypes::all()['sale-invoice']['formats']);
        $this->assertNotContains('thermal-3in', DocumentTypes::all()['sale-invoice']['formats']);

        $profile = $this->service->create($this->company, $this->attributes([
            'paper_format' => 'thermal-2in',
            'layout' => 'thermal',
        ]));

        $this->assertSame('thermal-2in', $profile->paper_format);
    }

    public function test_an_empty_or_overlong_name_is_rejected(): void
    {
        try {
            $this->service->create($this->company, $this->attributes(['name' => '   ']));
            $this->fail('An empty name was accepted.');
        } catch (\Illuminate\Validation\ValidationException $e) {
            $this->assertArrayHasKey('name', $e->errors());
        }

        try {
            $this->service->create($this->company, $this->attributes(['name' => str_repeat('x', 101)]));
            $this->fail('A 101-character name was accepted.');
        } catch (\Illuminate\Validation\ValidationException $e) {
            $this->assertArrayHasKey('name', $e->errors());
        }
    }

    public function test_unknown_configuration_keys_are_dropped(): void
    {
        $profile = $this->service->create($this->company, $this->attributes(), [
            'visibility' => ['show_grand_total' => false, 'inject_markup' => '<script>alert(1)</script>'],
        ]);

        $config = $profile->configFor('sale-invoice');

        $this->assertFalse($config['visibility']['show_grand_total']);
        $this->assertArrayNotHasKey('inject_markup', $config['visibility']);
    }

    public function test_a_thermal_layout_hides_the_signature_block(): void
    {
        $profile = $this->service->create($this->company, $this->attributes([
            'document_type' => 'sale-invoice',
            'paper_format' => 'thermal-80',
            'layout' => 'thermal',
        ]), [
            'visibility' => ['show_signatures' => true],
        ]);

        $this->assertFalse(
            $profile->configFor('sale-invoice')['visibility']['show_signatures'],
            'an 80 mm roll cannot fit three signatures',
        );
    }

    public function test_a_thermal_profile_overrides_a_sheet_type_default_for_signatures(): void
    {
        // payment-receipt defaults to a classic sheet layout. A profile that
        // chooses thermal must still lose the signature block: the effective
        // layout decides, not the document type's default.
        $profile = $this->service->create($this->company, $this->attributes([
            'document_type' => 'payment-receipt',
            'paper_format' => 'thermal-80',
            'layout' => 'thermal',
        ]), [
            'visibility' => ['show_signatures' => true],
        ]);

        $this->assertFalse(
            $profile->configFor('payment-receipt')['visibility']['show_signatures'],
            'a thermal payment receipt cannot fit the signature block',
        );
    }

    public function test_roll_paper_normalises_a_classic_layout_to_thermal(): void
    {
        $this->service->create($this->company, $this->attributes([
            'paper_format' => 'thermal-80',
            'layout' => 'classic',
            'is_default' => true,
        ]), [
            'visibility' => ['show_signatures' => true],
        ]);

        $context = app(DocumentRenderService::class)->resolve($this->company, 'sale-invoice');

        $this->assertSame('thermal', $context['layout'], 'a roll renders the receipt layout');
        $this->assertFalse($context['config']['visibility']['show_signatures']);
    }

    public function test_a_receipt_prefers_a_thermal_profile_over_an_a4_default(): void
    {
        $this->service->create($this->company, $this->attributes([
            'name' => 'A4 Default',
            'is_default' => true,
        ]));
        $receipt = $this->service->create($this->company, $this->attributes([
            'name' => 'Counter Receipt',
            'paper_format' => 'thermal-80',
            'layout' => 'thermal',
        ]));

        $context = app(DocumentRenderService::class)->resolveReceipt($this->company, 'sale-invoice');

        $this->assertSame('thermal-80', $context['paper']['id']);
        $this->assertSame($receipt->id, $context['profile_id']);
    }

    public function test_a_receipt_falls_back_to_80mm_when_no_thermal_profile_exists(): void
    {
        $this->service->create($this->company, $this->attributes([
            'name' => 'A4 Default',
            'is_default' => true,
        ]));

        $context = app(DocumentRenderService::class)->resolveReceipt($this->company, 'sale-invoice');

        $this->assertSame('thermal-80', $context['paper']['id']);
        $this->assertSame('thermal', $context['layout']);
    }

    public function test_resolving_without_a_profile_synthesizes_the_type_default(): void
    {
        $resolved = PrintProfileService::resolve($this->company, 'sale-invoice');

        $this->assertNull($resolved['id']);
        $this->assertSame('a4', $resolved['paper_format']);
        $this->assertSame('classic', $resolved['layout']);
        $this->assertArrayHasKey('visibility', $resolved['config']);
    }

    public function test_resolving_prefers_the_default_then_the_most_recent(): void
    {
        $older = $this->service->create($this->company, $this->attributes(['name' => 'Older']));
        $this->travel(1)->minutes();
        $newer = $this->service->create($this->company, $this->attributes(['name' => 'Newer']));

        $resolved = PrintProfileService::resolve($this->company, 'sale-invoice');
        $this->assertSame($newer->id, $resolved['id'], 'the most recently touched profile wins');

        $this->service->set_default($this->company, $older);
        $resolved = PrintProfileService::resolve($this->company, 'sale-invoice');
        $this->assertSame($older->id, $resolved['id'], 'an explicit default beats recency');
    }

    public function test_one_company_cannot_read_another_companies_profiles(): void
    {
        $otherOrganization = \App\Models\Organization::create(['name' => 'Other Org', 'code' => 'OPRINT', 'status' => 'active']);
        $otherCompany = Company::create(['name' => 'Other Co', 'code' => 'OPRT2', 'status' => 'active', 'organization_id' => $otherOrganization->id]);

        $mine = $this->service->create($this->company, $this->attributes());
        $theirs = $this->service->create($otherCompany, $this->attributes(['name' => 'Theirs']));

        $mineIds = array_column($this->service->listFor($this->company, 'sale-invoice'), 'id');
        $theirsIds = array_column($this->service->listFor($otherCompany, 'sale-invoice'), 'id');

        $this->assertSame([$mine->id], $mineIds);
        $this->assertSame([$theirs->id], $theirsIds);

        // The rows really are owned by their own companies, not just filtered.
        $this->assertSame($this->company->id, (int) DB::table('print_profiles')->where('id', $mine->id)->value('company_id'));
        $this->assertSame($otherCompany->id, (int) DB::table('print_profiles')->where('id', $theirs->id)->value('company_id'));
    }
}
