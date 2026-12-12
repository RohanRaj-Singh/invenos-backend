<?php

namespace Tests\Feature\Stitching;

use App\Domains\Company\Enums\CompanyRole;
use Inertia\Testing\AssertableInertia as Assert;

class StitchingWorkflowHttpTest extends StitchingTestCase
{
    public function test_a_valid_transition_updates_status_and_records_the_event(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/status", [
                'status' => 'in_progress',
                'notes' => 'Sent to the tailor.',
            ])
            ->assertRedirect();

        $this->assertSame('in_progress', $order->fresh()->production_status->value);

        $event = $order->fresh()->events()->where('type', 'status_changed')->latest('id')->firstOrFail();
        $this->assertSame('received', $event->from_value);
        $this->assertSame('in_progress', $event->to_value);
        $this->assertSame('Sent to the tailor.', $event->notes);
        $this->assertSame($this->admin->id, $event->user_id);
        $this->assertNotNull($event->created_at);
    }

    public function test_an_invalid_transition_is_rejected(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/status", ['status' => 'delivered'])
            ->assertSessionHasErrors('status');

        $this->assertSame('received', $order->fresh()->production_status->value);
    }

    public function test_override_needs_the_permission_and_a_reason(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $cashier = $this->user('salesman');
        $this->member($cashier, $this->stitchingCompany, CompanyRole::Cashier);
        $cashier->companies()->updateExistingPivot($this->stitchingCompany->id, [
            'permission_overrides' => json_encode(['stitching.update_status' => true]),
        ]);

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/status", [
                'status' => 'ready',
                'override' => true,
                'notes' => 'Rush job.',
            ])
            ->assertForbidden();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/status", [
                'status' => 'ready',
                'override' => true,
            ])
            ->assertSessionHasErrors('status');

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/status", [
                'status' => 'ready',
                'override' => true,
                'notes' => 'Rush job approved.',
            ])
            ->assertRedirect();

        $this->assertSame('ready', $order->fresh()->production_status->value);

        $event = $order->fresh()->events()->where('type', 'status_changed')->latest('id')->firstOrFail();
        $this->assertTrue($event->meta['override']);
    }

    public function test_a_terminal_order_cannot_be_reopened(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $order->forceFill(['production_status' => 'delivered'])->save();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/status", [
                'status' => 'in_progress',
                'override' => true,
                'notes' => 'Reopen?',
            ])
            ->assertSessionHasErrors('status');

        $this->assertSame('delivered', $order->fresh()->production_status->value);
    }

    public function test_tailor_assignment_reassignment_and_removal_are_recorded(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $tailor = $this->user('salesman');
        $this->member($tailor, $this->stitchingCompany, CompanyRole::Cashier);
        $second = $this->user('salesman');
        $this->member($second, $this->stitchingCompany, CompanyRole::Cashier);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/tailor", ['tailor_id' => $tailor->id, 'notes' => 'First assignment'])
            ->assertRedirect();

        $this->assertSame($tailor->id, $order->fresh()->tailor_id);
        $this->assertSame($tailor->name, $order->fresh()->tailor_name);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/tailor", ['tailor_id' => $second->id])
            ->assertRedirect();

        $this->assertSame($second->id, $order->fresh()->tailor_id);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/tailor", ['tailor_id' => null])
            ->assertRedirect();

        $this->assertNull($order->fresh()->tailor_id);

        $assignments = $order->fresh()->events()->where('type', 'tailor_assigned')->count();
        $this->assertSame(3, $assignments);
    }

    public function test_a_tailor_from_another_company_cannot_be_assigned(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $other = $this->company($this->organization('OTH'.uniqid()), 'OTHER');
        $foreign = $this->user('salesman');
        $this->member($foreign, $other, CompanyRole::Cashier);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/tailor", ['tailor_id' => $foreign->id])
            ->assertSessionHasErrors('tailor_id');

        $this->assertNull($order->fresh()->tailor_id);
    }

    public function test_orders_can_be_filtered_by_tailor(): void
    {
        $customer = $this->customer();
        $type = $this->garmentType();
        $first = $this->createOrder($customer, $type);
        $this->createOrder($customer, $type);

        $tailor = $this->user('salesman');
        $this->member($tailor, $this->stitchingCompany, CompanyRole::Cashier);

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$first->id}/tailor", ['tailor_id' => $tailor->id])
            ->assertRedirect();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get("/stitching/orders?tailor_id={$tailor->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('orders', 1)
                ->where('orders.0.id', $first->id)
            );
    }

    public function test_delivery_date_override_requires_permission_and_records_history(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $original = $order->expected_delivery_date->toDateString();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/delivery-date", [
                'expected_delivery_date' => '2026-12-20',
                'reason' => 'Customer requested a later date.',
            ])
            ->assertRedirect();

        $this->assertSame('2026-12-20', $order->fresh()->expected_delivery_date->toDateString());

        $event = $order->fresh()->events()->where('type', 'delivery_date_changed')->firstOrFail();
        $this->assertSame($original, $event->from_value);
        $this->assertSame('2026-12-20', $event->to_value);
    }

    public function test_cancellation_requires_permission_and_a_reason(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $cashier = $this->user('salesman');
        $this->member($cashier, $this->stitchingCompany, CompanyRole::Cashier);

        $this->actingInCompany($cashier, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/cancel", ['reason' => 'Nope'])
            ->assertForbidden();

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/cancel", [])
            ->assertSessionHasErrors('reason');

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->post("/stitching/orders/{$order->id}/cancel", ['reason' => 'Customer changed plans.'])
            ->assertRedirect();

        $this->assertSame('cancelled', $order->fresh()->production_status->value);
    }

    public function test_order_details_expose_workflow_actions_and_payment_data(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->actingInCompany($this->admin, $this->stitchingCompany)
            ->get("/stitching/orders/{$order->id}")
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('stitching/Orders/Show')
                ->has('nextStatuses', 1)
                ->where('nextStatuses.0.value', 'in_progress')
                ->has('payments', 0)
                ->where('refundDue', '0.00')
                ->has('tailors')
            );
    }
}
