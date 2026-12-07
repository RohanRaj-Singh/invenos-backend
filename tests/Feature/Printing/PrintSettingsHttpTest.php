<?php

namespace Tests\Feature\Printing;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Printing\PrintProfileService;
use App\Models\PrintProfile;
use Tests\Feature\Company\CompanyTestCase;

/**
 * The printing settings workspace: what it does over HTTP.
 *
 * The service-level behaviour is covered by PrintProfileTest; these tests cover
 * the routes — who may use them, that one company cannot touch another's
 * profiles, and that the preview resolves a draft the same way a real document
 * is resolved.
 */
class PrintSettingsHttpTest extends CompanyTestCase
{
    private $company;

    private $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $organization = $this->organization('PSH');
        $this->company = $this->company($organization, 'PSHCO');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);
    }

    private function acting()
    {
        return $this->actingInCompany($this->admin, $this->company);
    }

    public function test_the_workspace_lists_profiles_and_the_registries(): void
    {
        app(PrintProfileService::class)->create($this->company, [
            'name' => 'Counter Receipt',
            'document_type' => 'sale-invoice',
            'paper_format' => 'thermal-80',
            'layout' => 'thermal',
            'is_default' => true,
        ]);

        $response = $this->acting()->get('/company/settings/printing');

        $response->assertOk();
        $props = $response->inertiaProps();

        $this->assertArrayHasKey('sale-invoice', $props['profiles']);
        $this->assertArrayNotHasKey('pos-receipt', $props['profiles']);
        $this->assertSame('Counter Receipt', $props['profiles']['sale-invoice'][0]['name']);
        $this->assertArrayHasKey('a4', $props['paperFormats']);
        $this->assertArrayHasKey('thermal-58', $props['paperFormats']);
    }

    public function test_an_admin_can_create_a_profile_over_http(): void
    {
        $this->acting()->post('/company/settings/printing/profiles', [
            'name' => 'A5 Invoices',
            'document_type' => 'sale-invoice',
            'paper_format' => 'a5',
            'layout' => 'classic',
            'is_default' => true,
            'config' => ['visibility' => ['show_item_sku' => true]],
        ])->assertSessionHasNoErrors();

        $profile = PrintProfile::query()->where('company_id', $this->company->id)->first();

        $this->assertNotNull($profile, 'the profile was persisted');
        $this->assertSame('a5', $profile->paper_format);
        $this->assertTrue($profile->is_default);
        $this->assertTrue($profile->configFor('sale-invoice')['visibility']['show_item_sku']);
    }

    public function test_the_workspace_rejects_an_invalid_profile(): void
    {
        // A Sales Return is a sheet document; it cannot be printed on a roll.
        $this->acting()->post('/company/settings/printing/profiles', [
            'name' => 'Impossible',
            'document_type' => 'sale-return',
            'paper_format' => 'thermal-80',
            'layout' => 'classic',
        ])->assertSessionHasErrors();

        $this->assertSame(0, PrintProfile::query()->where('company_id', $this->company->id)->count());
    }

    public function test_a_profile_from_another_company_cannot_be_edited_or_deleted(): void
    {
        $otherOrganization = $this->organization('PSH-OTHER');
        $otherCompany = $this->company($otherOrganization, 'PSHOTH');
        $foreign = app(PrintProfileService::class)->create($otherCompany, [
            'name' => 'Foreign',
            'document_type' => 'sale-invoice',
            'paper_format' => 'a4',
            'layout' => 'classic',
        ]);

        $this->acting()->put("/company/settings/printing/profiles/{$foreign->id}", [
            'name' => 'Hijacked',
            'document_type' => 'sale-invoice',
            'paper_format' => 'a4',
            'layout' => 'classic',
        ])->assertNotFound();

        $this->acting()->delete("/company/settings/printing/profiles/{$foreign->id}")->assertNotFound();

        $this->assertSame('Foreign', $foreign->fresh()->name, 'the foreign profile is untouched');
    }

    public function test_a_profile_can_be_duplicated_and_made_default_over_http(): void
    {
        $profile = app(PrintProfileService::class)->create($this->company, [
            'name' => 'Original',
            'document_type' => 'sale-invoice',
            'paper_format' => 'a4',
            'layout' => 'classic',
        ]);

        $this->acting()->post("/company/settings/printing/profiles/{$profile->id}/duplicate")
            ->assertSessionHasNoErrors();

        $this->assertSame(2, PrintProfile::query()->where('company_id', $this->company->id)->count());

        $copy = PrintProfile::query()->where('company_id', $this->company->id)->where('name', 'Original (copy)')->first();
        $this->assertNotNull($copy);

        $this->acting()->post("/company/settings/printing/profiles/{$copy->id}/default")
            ->assertSessionHasNoErrors();

        $this->assertTrue($copy->fresh()->is_default);
        $this->assertFalse($profile->fresh()->is_default, 'the previous default was unset');
    }

    public function test_the_preview_resolves_the_company_default_profile(): void
    {
        app(PrintProfileService::class)->create($this->company, [
            'name' => 'Narrow Invoices',
            'document_type' => 'sale-invoice',
            'paper_format' => 'custom',
            'custom_width_mm' => 120,
            'custom_height_mm' => 200,
            'layout' => 'classic',
            'is_default' => true,
        ], ['visibility' => ['show_subtotal' => false]]);

        $response = $this->acting()->getJson('/company/settings/printing/preview/sale-invoice');
        $response->assertOk();

        $document = $response->json('document');

        $this->assertSame('custom', $document['paper']['id'], 'the preview uses the default profile paper');
        $this->assertEqualsWithDelta(120, $document['paper']['widthMm'], 0.01);
        $this->assertFalse($document['config']['visibility']['show_subtotal'], 'the preview carries the profile visibility');
    }

    public function test_the_preview_applies_an_unsaved_draft(): void
    {
        $response = $this->acting()->getJson(
            '/company/settings/printing/preview/sale-invoice?'.http_build_query([
                'config' => ['visibility' => ['show_grand_total' => false]],
            ]),
        );

        $response->assertOk();

        $visibility = $response->json('document.config.visibility');

        $this->assertFalse($visibility['show_grand_total'], 'the draft is applied without saving');
        $this->assertTrue($visibility['show_subtotal'], 'untouched settings keep their defaults');
    }

    public function test_the_preview_applies_unsaved_paper_and_layout(): void
    {
        $response = $this->acting()->getJson(
            '/company/settings/printing/preview/sale-invoice?'.http_build_query([
                'layout' => 'compact',
                'paper_format' => 'a5',
            ]),
        );

        $response->assertOk();

        $this->assertSame('a5', $response->json('document.paper.id'), 'the unsaved paper is previewed');
        $this->assertSame('compact', $response->json('document.layout'), 'the unsaved layout is previewed');
    }

    public function test_the_preview_applies_unsaved_custom_paper(): void
    {
        $response = $this->acting()->getJson(
            '/company/settings/printing/preview/sale-invoice?'.http_build_query([
                'paper_format' => 'custom',
                'custom_width_mm' => 100,
                'custom_height_mm' => 150,
            ]),
        );

        $response->assertOk();

        $this->assertSame('custom', $response->json('document.paper.id'));
        $this->assertEqualsWithDelta(100, $response->json('document.paper.widthMm'), 0.01);
        $this->assertEqualsWithDelta(150, $response->json('document.paper.heightMm'), 0.01);
    }

    public function test_an_unknown_document_type_is_refused(): void
    {
        // A ValidationException renders as 422, not a silent empty preview.
        $this->acting()->getJson('/company/settings/printing/preview/quotation')->assertStatus(422);
    }

    public function test_a_user_without_settings_permission_cannot_open_the_workspace(): void
    {
        // 'salesman' is the supported non-admin role; cashiers are legacy aliases.
        $salesman = $this->user('salesman');
        $this->member($salesman, $this->company, CompanyRole::Salesman);

        $this->actingInCompany($salesman, $this->company)
            ->get('/company/settings/printing')
            ->assertForbidden();
    }
}
