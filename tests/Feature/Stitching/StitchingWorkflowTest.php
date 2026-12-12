<?php

namespace Tests\Feature\Stitching;

use App\Domains\Stitching\Enums\ProductionStatus;
use App\Domains\Stitching\Exceptions\InvalidStitchingTransition;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingWorkflow;

class StitchingWorkflowTest extends StitchingTestCase
{
    public function test_every_configured_transition_is_accepted(): void
    {
        $workflow = app(StitchingWorkflow::class);

        $expected = [
            'received' => ['in_progress'],
            'in_progress' => ['ready_for_fitting', 'ready'],
            'ready_for_fitting' => ['in_progress', 'ready'],
            'ready' => ['delivered'],
            'delivered' => [],
            'cancelled' => [],
        ];

        foreach ($expected as $from => $targets) {
            $actual = array_map(
                fn (ProductionStatus $status) => $status->value,
                $workflow->transitionsFrom(ProductionStatus::from($from)),
            );
            $actual = array_values(array_diff($actual, ['cancelled']));

            $this->assertSame($targets, $actual, "Transitions from {$from}");
        }
    }

    public function test_valid_transitions_advance_status_and_record_history(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $service = app(StitchingOrderService::class);

        $order = $service->updateStatus($order, ProductionStatus::InProgress, $this->admin);
        $order = $service->updateStatus($order, ProductionStatus::ReadyForFitting, $this->admin, 'Trial with Ali.');
        $order = $service->updateStatus($order, ProductionStatus::Ready, $this->admin);

        $this->assertSame(ProductionStatus::Ready, $order->production_status);

        $history = $order->events()->where('type', 'status_changed')->orderBy('id')->get();
        $this->assertCount(4, $history); // created → received, then three moves
        $this->assertSame('received', $history[1]->from_value);
        $this->assertSame('ready_for_fitting', $history[2]->to_value);
        $this->assertSame('Trial with Ali.', $history[2]->notes);
        $this->assertSame('ready', $history[3]->to_value);
        $this->assertSame($this->admin->id, $history[3]->user_id);
    }

    public function test_an_order_can_skip_fitting(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $service = app(StitchingOrderService::class);

        $order = $service->updateStatus($order, ProductionStatus::InProgress, $this->admin);
        $order = $service->updateStatus($order, ProductionStatus::Ready, $this->admin);

        $this->assertSame(ProductionStatus::Ready, $order->production_status);
    }

    public function test_invalid_transition_is_rejected(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->expectException(InvalidStitchingTransition::class);
        app(StitchingOrderService::class)->updateStatus($order, ProductionStatus::Ready, $this->admin);
    }

    public function test_authorized_override_can_skip_steps_and_is_marked(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $order = app(StitchingOrderService::class)->updateStatus(
            $order,
            ProductionStatus::Ready,
            $this->admin,
            'Rush job approved by manager.',
            override: true,
        );

        $this->assertSame(ProductionStatus::Ready, $order->production_status);

        $event = $order->events()->where('type', 'status_changed')->latest('id')->first();
        $this->assertTrue($event->meta['override']);
    }

    public function test_override_requires_a_reason(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->expectException(InvalidStitchingTransition::class);
        app(StitchingOrderService::class)->updateStatus(
            $order,
            ProductionStatus::Ready,
            $this->admin,
            null,
            override: true,
        );
    }

    public function test_a_delivered_order_cannot_be_reopened(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());
        $order->forceFill(['production_status' => ProductionStatus::Delivered])->save();

        $this->expectException(InvalidStitchingTransition::class);
        app(StitchingOrderService::class)->updateStatus(
            $order->fresh(),
            ProductionStatus::InProgress,
            $this->admin,
            'Reopen attempt.',
            override: true,
        );
    }

    public function test_cancelling_goes_through_the_cancel_action_not_status_update(): void
    {
        $order = $this->createOrder($this->customer(), $this->garmentType());

        $this->expectException(InvalidStitchingTransition::class);
        app(StitchingOrderService::class)->updateStatus($order, ProductionStatus::Cancelled, $this->admin);
    }
}
