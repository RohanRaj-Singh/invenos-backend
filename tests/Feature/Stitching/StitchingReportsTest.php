<?php

namespace Tests\Feature\Stitching;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Stitching\DTOs\CreateStitchingOrderData;
use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingPaymentService;
use App\Domains\Stitching\Services\StitchingReportService;
use App\Models\StitchingOrder;
use Inertia\Testing\AssertableInertia as Assert;

class StitchingReportsTest extends StitchingTestCase
{
    public function test_reports_aggregate_operational_and_financial_data(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();

        $active = $this->createOrder($customer, $type, ['order_date' => '2026-12-01']);
        $this->pay($active, '400');

        $cancelled = $this->createOrder($customer, $type, ['order_date' => '2026-12-02']);
        $this->pay($cancelled, '200');
        app(StitchingOrderService::class)->cancel($cancelled->fresh(), 'Cancelled.', $this->admin);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/reports')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('stitching/Reports')
                ->where('operational.received', 2)
                ->where('operational.completed', 0)
                ->where('financial.order_value', '1000.00')
                ->where('financial.outstanding', '600.00')
                ->where('financial.refund_due', '200.00')
                ->where('financial.cancelled_value', '1000.00')
                ->where('financial.cancelled_count', 1)
                ->where('financial.collected', '600.00')
                ->where('financial.reversed', '0.00')
                ->has('operational.by_status', 6)
                ->has('financial.by_method', 1)
            );
    }

    public function test_date_range_filter(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $this->createOrder($customer, $type, ['order_date' => '2026-12-01']);
        $this->createOrder($customer, $type, ['order_date' => '2026-12-02']);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/reports?date_from=2026-12-02&date_to=2026-12-02')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('operational.received', 1));
    }

    public function test_tailor_production_and_payment_filters(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $first = $this->createOrder($customer, $type);
        $second = $this->createOrder($customer, $type);
        $this->pay($second, '300');

        $tailor = $this->user('salesman');
        $this->member($tailor, $this->stitchingCompany, CompanyRole::Cashier);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$first->id}/tailor", ['tailor_id' => $tailor->id])
            ->assertRedirect();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get("/stitching/reports?tailor_id={$tailor->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('operational.received', 1));

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/reports?status=received')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('operational.received', 2));

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/reports?payment_status=partial')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('operational.received', 1));
    }

    public function test_garment_type_filter(): void
    {
        $customer = $this->customer();
        $shirt = $this->garmentType(['chest' => 'Chest']);
        $trouser = $this->garmentType(['waist' => 'Waist']);
        $this->createOrder($customer, $shirt, [
            'items' => [[
                'garment_type_id' => $shirt->id,
                'quantity' => 1,
                'unit_price' => '500',
                'measurements' => $this->measurementsFor($shirt, ['chest' => 40]),
            ]],
        ]);
        $this->createOrder($customer, $trouser, [
            'items' => [[
                'garment_type_id' => $trouser->id,
                'quantity' => 1,
                'unit_price' => '500',
                'measurements' => $this->measurementsFor($trouser, ['waist' => 34]),
            ]],
        ]);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get("/stitching/reports?garment_type_id={$trouser->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('operational.received', 1)
                ->has('operational.by_garment', 1)
            );
    }

    public function test_reports_are_company_isolated(): void
    {
        $this->createOrder($this->customer(), $this->garmentType());

        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');
        $this->useCompany($other);
        $foreignCustomer = $this->customer();
        $foreignType = app(StitchingMeasurementService::class)
            ->createGarmentType($other, ['name' => 'Foreign']);
        app(StitchingMeasurementService::class)
            ->createField($foreignType, ['code' => 'chest', 'label' => 'Chest', 'unit' => 'in']);
        app(StitchingOrderService::class)->create(
            $other,
            $this->admin,
            CreateStitchingOrderData::fromArray([
                'customer_id' => $foreignCustomer->id,
                'order_date' => '2026-12-01',
                'priority' => 'standard',
                'items' => [[
                    'garment_type_id' => $foreignType->id,
                    'quantity' => 1,
                    'unit_price' => '500',
                    'measurements' => [['field_id' => $foreignType->measurementFields()->first()->id, 'value' => 40]],
                ]],
            ]),
        );

        $this->useCompany($this->stitchingCompany);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/reports')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('operational.received', 1));
    }

    public function test_average_completion_time(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $order->forceFill([
            'production_status' => 'delivered',
            'created_at' => now()->subHours(4),
            'delivered_at' => now(),
        ])->save();

        $data = app(StitchingReportService::class)->operational($this->stitchingCompany, $this->emptyFilters());

        $this->assertNotNull($data['average_completion_hours']);
        $this->assertEqualsWithDelta(4.0, $data['average_completion_hours'], 0.2);
    }

    public function test_csv_export_streams_filtered_orders(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $response = $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get('/stitching/reports/export');

        $response->assertOk();
        $this->assertStringContainsString('attachment', (string) $response->headers->get('content-disposition'));
        $content = $response->streamedContent();
        $this->assertStringContainsString($order->order_number, $content);
        $this->assertStringContainsString('Outstanding', $content);
    }

    public function test_csv_export_requires_permission(): void
    {
        $cashier = $this->user('salesman');
        $this->member($cashier, $this->stitchingCompany, CompanyRole::Cashier);

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->get('/stitching/reports/export')
            ->assertForbidden();

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->get('/stitching/reports')
            ->assertForbidden();
    }

    private function pay(StitchingOrder $order, string $amount): void
    {
        app(StitchingPaymentService::class)->record(
            $order->fresh(),
            new RecordStitchingPaymentData($amount, 'cash', null, null, null, null),
            $this->admin,
        );
    }

    /** @return array<string, mixed> */
    private function emptyFilters(): array
    {
        return [
            'date_from' => null, 'date_to' => null, 'tailor_id' => null,
            'status' => null, 'payment_status' => null, 'garment_type_id' => null,
        ];
    }
}
