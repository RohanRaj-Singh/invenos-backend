<?php

namespace Tests\Feature\Stitching;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Printing\DocumentRenderService;
use App\Domains\Printing\DocumentTypes;
use App\Domains\Printing\PrintProfileService;
use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingPaymentService;
use App\Domains\Stitching\Services\StitchingSettingsService;
use App\Models\StitchingMeasurementField;
use App\Models\StitchingMeasurementProfile;
use App\Models\StitchingOrder;
use Inertia\Testing\AssertableInertia as Assert;

class StitchingPrintingTest extends StitchingTestCase
{
    public function test_stitching_receipt_is_registered_with_sheet_and_roll_formats(): void
    {
        $type = DocumentTypes::find('stitching-receipt');

        $this->assertNotNull($type);
        $this->assertSame('Stitching Order Receipt', $type['label']);
        $this->assertContains('classic', $type['layouts']);
        $this->assertContains('thermal', $type['layouts']);
        $this->assertContains('a4', $type['formats']);
        $this->assertContains('a5', $type['formats']);
        $this->assertContains('thermal-80', $type['formats']);
        $this->assertContains('thermal-58', $type['formats']);
    }

    public function test_company_specific_print_profiles_resolve_per_company(): void
    {
        $profiles = app(PrintProfileService::class);

        $thermal = $profiles->create($this->stitchingCompany, [
            'name' => 'Counter slip',
            'document_type' => 'stitching-receipt',
            'paper_format' => 'thermal-80',
            'layout' => 'thermal',
            'is_default' => true,
        ]);

        $resolved = PrintProfileService::resolve($this->stitchingCompany, 'stitching-receipt');
        $this->assertSame($thermal->id, $resolved['id']);
        $this->assertSame('thermal-80', $resolved['paper_format']);
        $this->assertSame('thermal', $resolved['layout']);

        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');
        $otherResolved = PrintProfileService::resolve($other, 'stitching-receipt');
        $this->assertNull($otherResolved['id']);
        $this->assertSame('a4', $otherResolved['paper_format']);
    }

    public function test_full_receipt_uses_order_snapshots_not_current_definitions(): void
    {
        [$order, $profile, $field] = $this->orderWithProfile();

        // After the order: rename the field, change the saved profile, change
        // the company terms. None of it may reach the printed receipt.
        app(StitchingMeasurementService::class)->updateField($field, ['label' => 'Upper Chest']);
        $profile->forceFill(['measurements' => ['chest' => 99, 'waist' => 99, 'length' => 99]])->save();
        app(StitchingSettingsService::class)->update($this->stitchingCompany, ['default_terms' => 'Terms B']);

        $context = app(DocumentRenderService::class)->resolve($this->stitchingCompany, 'stitching-receipt');
        $html = view('documents.stitching-receipt', ['order' => $order, 'document' => $context])->render();

        $this->assertStringContainsString($order->order_number, $html);
        $this->assertStringContainsString('Chest', $html);
        $this->assertStringContainsString('40', $html);
        $this->assertStringNotContainsString('Upper Chest', $html);
        $this->assertStringContainsString('Terms A', $html);
        $this->assertStringNotContainsString('Terms B', $html);
    }

    public function test_thermal_receipt_is_a_separate_narrow_layout(): void
    {
        [$order] = $this->orderWithProfile();
        $profiles = app(PrintProfileService::class);

        $thermal = $profiles->create($this->stitchingCompany, [
            'name' => 'Counter slip',
            'document_type' => 'stitching-receipt',
            'paper_format' => 'thermal-80',
            'layout' => 'thermal',
            'is_default' => true,
        ]);

        $context = app(DocumentRenderService::class)->resolve($this->stitchingCompany, 'stitching-receipt', $thermal->id);
        $html = view('documents.thermal-stitching-receipt', ['order' => $order, 'document' => $context])->render();

        $this->assertStringContainsString($order->order_number, $html);
        $this->assertStringContainsString('STITCHING ORDER', $html);
        $this->assertStringContainsString('TOTAL', $html);
        $this->assertStringContainsString('Chest', $html);
        // The thermal slip never carries the sheet's signature block.
        $this->assertStringNotContainsString('Customer Acknowledgment', $html);
        $this->assertStringNotContainsString('class="signatures"', $html);
    }

    public function test_cancelled_order_with_refund_renders_the_refund_due(): void
    {
        $customer = $this->customer();
        $order = $this->createOrder($customer, $this->garmentType());
        app(StitchingPaymentService::class)->record(
            $order,
            new RecordStitchingPaymentData('400', 'cash', null, null, null, null),
            $this->admin,
        );
        app(StitchingOrderService::class)->cancel($order->fresh(), 'Cancelled.', $this->admin);

        $context = app(DocumentRenderService::class)->resolve($this->stitchingCompany, 'stitching-receipt');
        $html = view('documents.stitching-receipt', ['order' => $order->fresh(), 'document' => $context])->render();

        $this->assertStringContainsString('CANCELLED', $html);
        $this->assertStringContainsString('Refund Due', $html);
        $this->assertStringContainsString('400', $html);
    }

    public function test_print_surface_renders_and_is_authorized(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get("/stitching/orders/{$order->id}/print")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('stitching/Print/OrderReceipt')
                ->where('order.id', $order->id)
                ->has('document')
                ->has('profiles')
            );

        $cashier = $this->user('salesman');
        $this->member($cashier, $this->stitchingCompany, CompanyRole::Cashier);

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->get("/stitching/orders/{$order->id}/print")
            ->assertForbidden();
    }

    public function test_pdf_route_renders_the_receipt_through_the_pdf_engine(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $response = $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get("/stitching/orders/{$order->id}/pdf");

        $response->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $response->headers->get('content-type'));
    }

    public function test_print_settings_preview_uses_a_real_stitching_order(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/company/settings/printing/preview/stitching-receipt?real=1')
            ->assertOk()
            ->assertJsonPath('real_available', true)
            ->assertJsonPath('transaction.label', $order->order_number)
            ->assertJsonPath('sample.order_number', 'SAMPLE-ST-0001');
    }

    /**
     * @return array{0: StitchingOrder, 1: StitchingMeasurementProfile, 2: StitchingMeasurementField}
     */
    private function orderWithProfile(): array
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $service = app(StitchingMeasurementService::class);
        $profile = $service->saveCustomerProfile($this->stitchingCompany, $customer, $type->id, 'Shirt', 'in', [
            'chest' => 40, 'waist' => 34, 'length' => 30,
        ]);
        $field = $type->measurementFields()->where('code', 'chest')->firstOrFail();

        app(StitchingSettingsService::class)->update($this->stitchingCompany, ['default_terms' => 'Terms A']);

        $order = $this->createOrder($customer, $type, [
            'items' => [[
                'garment_type_id' => $type->id,
                'quantity' => 1,
                'unit_price' => '1000',
                'measurement_profile_id' => $profile->id,
                'measurements' => $this->measurementsFor($type, ['chest' => 40, 'waist' => 34, 'length' => 30]),
            ]],
        ]);

        return [$order->fresh(['items']), $profile, $field];
    }
}
