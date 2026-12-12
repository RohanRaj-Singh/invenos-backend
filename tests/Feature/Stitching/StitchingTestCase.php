<?php

namespace Tests\Feature\Stitching;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Stitching\DTOs\CreateStitchingOrderData;
use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Models\Company;
use App\Models\Contact;
use App\Models\StitchingGarmentType;
use App\Models\StitchingOrder;
use App\Models\User;
use Tests\Feature\Company\CompanyTestCase;

abstract class StitchingTestCase extends CompanyTestCase
{
    protected Company $stitchingCompany;

    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = $this->user('admin');
        $this->stitchingCompany = $this->company($this->organization('ST'.uniqid()), 'STCH');
        $this->member($this->admin, $this->stitchingCompany, CompanyRole::Admin);

        $context = app(CompanyContext::class);
        $context->set($this->stitchingCompany, collect([$this->stitchingCompany]), CompanyRole::Admin);
        $context->setEffectivePermissions(
            app(AuthorizationService::class)->companyPermissions($this->admin, $this->stitchingCompany),
        );
    }

    protected function useCompany(Company $company): void
    {
        $context = app(CompanyContext::class);
        $context->set($company, collect([$company]), CompanyRole::Admin);
        $context->setEffectivePermissions(
            app(AuthorizationService::class)->companyPermissions($this->admin, $company),
        );
    }

    protected function customer(array $attributes = []): Contact
    {
        return Contact::create(array_merge([
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Customer '.uniqid(),
            'phone' => '0300-'.random_int(1000000, 9999999),
        ], $attributes));
    }

    /**
     * @param  array<string, string>  $fields  code => label
     */
    protected function garmentType(
        array $fields = ['chest' => 'Chest', 'waist' => 'Waist', 'length' => 'Shirt Length'],
        array $attributes = [],
    ): StitchingGarmentType {
        $service = app(StitchingMeasurementService::class);

        $type = $service->createGarmentType($this->stitchingCompany, array_merge([
            'name' => 'Garment '.uniqid(),
        ], $attributes));

        $order = 0;

        foreach ($fields as $code => $label) {
            $service->createField($type, [
                'code' => $code,
                'label' => $label,
                'unit' => 'in',
                'sort_order' => $order++,
            ]);
        }

        return $type->fresh();
    }

    /**
     * @param  array<string, mixed>  $values  code => value
     */
    protected function measurementsFor(StitchingGarmentType $type, array $values): array
    {
        $fields = $type->measurementFields()->get()->keyBy('code');
        $rows = [];

        foreach ($values as $code => $value) {
            $rows[] = ['field_id' => $fields[$code]->id, 'value' => $value];
        }

        return $rows;
    }

    protected function orderPayload(
        Contact $customer,
        StitchingGarmentType $type,
        array $overrides = [],
    ): array {
        return array_merge([
            'customer_id' => $customer->id,
            'order_date' => '2026-12-01',
            'priority' => 'standard',
            'items' => [[
                'garment_type_id' => $type->id,
                'quantity' => 1,
                'unit_price' => '1000',
                'measurements' => $this->defaultMeasurements($type),
            ]],
            'advance_amount' => 0,
        ], $overrides);
    }

    /** Values for the fields this garment actually has. */
    protected function defaultMeasurements(StitchingGarmentType $type): array
    {
        $defaults = ['chest' => 40, 'waist' => 34, 'length' => 30];
        $values = [];

        foreach ($type->measurementFields()->pluck('code') as $code) {
            $values[$code] = $defaults[$code] ?? 20;
        }

        return $this->measurementsFor($type, $values);
    }

    protected function createOrder(
        Contact $customer,
        StitchingGarmentType $type,
        array $overrides = [],
    ): StitchingOrder {
        $payload = $this->orderPayload($customer, $type, $overrides);

        return app(StitchingOrderService::class)->create(
            $this->stitchingCompany,
            $this->admin,
            CreateStitchingOrderData::fromArray($payload),
        );
    }
}
