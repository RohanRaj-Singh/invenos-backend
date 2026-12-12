<?php

namespace App\Domains\Stitching\Services;

use App\Domains\Ledger\PartyBalance;
use App\Domains\Stitching\DTOs\CreateStitchingOrderData;
use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\DTOs\StitchingOrderItemData;
use App\Domains\Stitching\DTOs\UpdateStitchingOrderData;
use App\Domains\Stitching\Enums\OrderEventType;
use App\Domains\Stitching\Enums\PaymentStatus;
use App\Domains\Stitching\Enums\Priority;
use App\Domains\Stitching\Enums\ProductionStatus;
use App\Domains\Stitching\Support\Money;
use App\Domains\Stitching\Support\WorkingDayCalculator;
use App\Models\Company;
use App\Models\Contact;
use App\Models\StitchingGarmentType;
use App\Models\StitchingMeasurementProfile;
use App\Models\StitchingOrder;
use App\Models\StitchingOrderItem;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StitchingOrderService
{
    public function __construct(
        private readonly StitchingSettingsService $settings,
        private readonly StitchingMeasurementService $measurements,
        private readonly StitchingWorkflow $workflow,
        private readonly WorkingDayCalculator $workingDays,
        private readonly StitchingOrderNumberService $numbers,
        private readonly StitchingPaymentService $payments,
    ) {}

    public function create(Company $company, User $actor, CreateStitchingOrderData $data): StitchingOrder
    {
        return DB::transaction(function () use ($company, $actor, $data) {
            $contact = $this->resolveCustomer($data->contactId);
            $tailor = $this->resolveTailor($company, $data->tailorId);
            $prepared = $this->prepareItems($contact, $data->items);
            [$stitchingCharges, $total, $stitchingOverride] = $this->totals(
                $prepared,
                $data->additionalCharges,
                $data->discount,
                $data->stitchingChargesOverride,
            );
            $deliveryDate = $this->deliveryDate($company, $data);
            $orderDate = CarbonImmutable::parse($data->orderDate)->startOfDay();
            $number = $this->numbers->next($company, $orderDate);

            $order = StitchingOrder::create([
                'company_id' => $company->id,
                'order_number' => $number['number'],
                'order_sequence' => $number['sequence'],
                'contact_id' => $contact->id,
                'customer_name' => $contact->name,
                'customer_phone' => $contact->phone,
                'tailor_id' => $tailor?->id,
                'tailor_name' => $tailor?->name,
                'tailor_assigned_at' => $tailor !== null ? now() : null,
                'order_date' => $orderDate->toDateString(),
                'expected_delivery_date' => $deliveryDate->toDateString(),
                'priority' => $data->priority,
                'production_status' => ProductionStatus::Received,
                'payment_status' => PaymentStatus::derive($total, '0'),
                'stitching_charges' => $stitchingCharges,
                'stitching_charges_override' => $stitchingOverride,
                'additional_charges' => Money::of($data->additionalCharges),
                'discount' => Money::of($data->discount),
                'total_amount' => $total,
                'paid_amount' => '0.00',
                'outstanding_balance' => $total,
                'customer_instructions' => $data->customerInstructions,
                'internal_notes' => $data->internalNotes,
                'terms_snapshot' => $this->settings->defaultTerms($company),
                'created_by' => $actor->username ?? $actor->name,
            ]);

            foreach ($prepared as $index => $item) {
                $order->items()->create($this->itemAttributes($item, $index));
            }

            $this->saveRequestedProfiles($company, $contact, $order, $prepared, $actor);

            $this->recordEvent($order, OrderEventType::Created, null, ProductionStatus::Received->value, [
                'priority' => $data->priority->value,
                'total_amount' => $total,
                'expected_delivery_date' => $deliveryDate->toDateString(),
            ], null, $actor);

            $this->recordEvent($order, OrderEventType::StatusChanged, null, ProductionStatus::Received->value, null, 'Order created.', $actor);

            PartyBalance::apply($contact, Money::toFloat($total));

            if (Money::isPositive(Money::of($data->advanceAmount))) {
                $this->payments->record($order, new RecordStitchingPaymentData(
                    amount: Money::of($data->advanceAmount),
                    method: $data->advanceMethod ?: 'cash',
                    date: $orderDate->toDateString(),
                    reference: $data->advanceReference,
                    notes: 'Advance at order creation',
                    idempotencyKey: 'order-advance',
                ), $actor);
            }

            return $order->fresh(['items', 'events']);
        });
    }

    public function update(StitchingOrder $order, UpdateStitchingOrderData $data, User $actor): StitchingOrder
    {
        return DB::transaction(function () use ($order, $data, $actor) {
            $locked = StitchingOrder::forCompany((int) $order->company_id)->lockForUpdate()->findOrFail($order->id);

            if ($locked->isTerminal()) {
                throw ValidationException::withMessages([
                    'order' => 'A completed or cancelled order cannot be edited.',
                ]);
            }

            $oldTotal = (string) $locked->total_amount;
            $existingItems = $locked->items()->get();
            $oldSnapshots = $existingItems
                ->map(fn (StitchingOrderItem $item) => $item->measurements ?? [])
                ->values()
                ->all();

            $activeTypeIds = StitchingGarmentType::query()
                ->whereIn('id', $existingItems->pluck('garment_type_id')->unique()->values())
                ->where('is_active', true)
                ->pluck('id');

            $preservedByType = $existingItems
                ->whereNotIn('garment_type_id', $activeTypeIds)
                ->keyBy('garment_type_id')
                ->all();

            $prepared = $this->prepareItems($locked->contact, $data->items, $preservedByType);
            [$stitching, $total, $stitchingOverride] = $this->totals(
                $prepared,
                $data->additionalCharges,
                $data->discount,
                $data->stitchingChargesOverride,
            );

            $paid = $this->payments->paidTotal($locked);

            if (Money::compare($total, $paid) < 0) {
                throw ValidationException::withMessages([
                    'discount' => 'The order total cannot be less than the amount already paid.',
                ]);
            }

            $preservedIds = array_values(array_filter(array_column($prepared, 'preserved_item_id')));

            $locked->items()->whereNotIn('id', $preservedIds)->delete();

            foreach ($prepared as $index => $item) {
                if (($item['preserved_item_id'] ?? null) !== null) {
                    continue;
                }

                $locked->items()->create($this->itemAttributes($item, $index));
            }

            $locked->forceFill([
                'stitching_charges' => $stitching,
                'stitching_charges_override' => $stitchingOverride,
                'additional_charges' => Money::of($data->additionalCharges),
                'discount' => Money::of($data->discount),
                'total_amount' => $total,
                'customer_instructions' => $data->customerInstructions,
                'internal_notes' => $data->internalNotes,
            ])->save();

            $delta = Money::sub($total, $oldTotal);

            if ($locked->contact !== null && ! Money::isZero($delta)) {
                PartyBalance::apply($locked->contact, Money::toFloat($delta));
            }

            $this->payments->refreshCache($locked);

            $newSnapshots = collect($prepared)->map(fn (array $item) => $item['measurements'])->all();

            if ($oldSnapshots !== $newSnapshots) {
                $this->recordEvent(
                    $locked,
                    OrderEventType::MeasurementsUpdated,
                    null,
                    null,
                    ['previous' => $oldSnapshots],
                    'Measurements changed while editing the order.',
                    $actor,
                );
            }

            if (Money::compare($oldTotal, $total) !== 0) {
                $this->recordEvent($locked, OrderEventType::ChargesUpdated, $oldTotal, $total, null, null, $actor);
            }

            return $locked->fresh(['items', 'events']);
        });
    }

    public function updateStatus(
        StitchingOrder $order,
        ProductionStatus $to,
        User $actor,
        ?string $notes = null,
        bool $override = false,
    ): StitchingOrder {
        return DB::transaction(function () use ($order, $to, $actor, $notes, $override) {
            $locked = StitchingOrder::forCompany((int) $order->company_id)->lockForUpdate()->findOrFail($order->id);
            $from = $locked->production_status;

            if ($from === ProductionStatus::Cancelled) {
                throw ValidationException::withMessages([
                    'status' => 'A cancelled order cannot change status.',
                ]);
            }

            $this->workflow->assertTransition($from, $to, $override, $notes);

            $locked->forceFill([
                'production_status' => $to,
                'delivered_at' => $to === ProductionStatus::Delivered
                    ? ($locked->delivered_at ?? now())
                    : $locked->delivered_at,
            ])->save();

            $this->recordEvent(
                $locked,
                OrderEventType::StatusChanged,
                $from->value,
                $to->value,
                $override ? ['override' => true] : null,
                $notes,
                $actor,
            );

            return $locked->fresh(['items', 'events']);
        });
    }

    public function assignTailor(
        StitchingOrder $order,
        ?int $tailorId,
        User $actor,
        ?string $notes = null,
    ): StitchingOrder {
        return DB::transaction(function () use ($order, $tailorId, $actor, $notes) {
            $locked = StitchingOrder::forCompany((int) $order->company_id)->lockForUpdate()->findOrFail($order->id);

            if ($locked->isTerminal()) {
                throw ValidationException::withMessages([
                    'tailor_id' => 'A completed or cancelled order cannot be reassigned.',
                ]);
            }

            $company = $locked->company()->firstOrFail();
            $tailor = $this->resolveTailor($company, $tailorId);
            $fromId = $locked->tailor_id;
            $fromName = $locked->tailor_name;

            $locked->forceFill([
                'tailor_id' => $tailor?->id,
                'tailor_name' => $tailor?->name,
                'tailor_assigned_at' => $tailor !== null ? now() : null,
            ]);

            if ($notes !== null) {
                $locked->tailor_notes = $notes;
            }

            $locked->save();

            $this->recordEvent(
                $locked,
                OrderEventType::TailorAssigned,
                $fromName,
                $tailor?->name,
                ['from_user_id' => $fromId, 'to_user_id' => $tailor?->id],
                $notes,
                $actor,
            );

            return $locked->fresh(['items', 'events']);
        });
    }

    public function changeDeliveryDate(
        StitchingOrder $order,
        string $date,
        User $actor,
        string $reason,
    ): StitchingOrder {
        $reason = trim($reason);

        if ($reason === '') {
            throw ValidationException::withMessages([
                'reason' => 'A reason is required when changing the delivery date.',
            ]);
        }

        return DB::transaction(function () use ($order, $date, $actor, $reason) {
            $locked = StitchingOrder::forCompany((int) $order->company_id)->lockForUpdate()->findOrFail($order->id);

            if ($locked->isTerminal()) {
                throw ValidationException::withMessages([
                    'expected_delivery_date' => 'A completed or cancelled order cannot be rescheduled.',
                ]);
            }

            $newDate = CarbonImmutable::parse($date)->startOfDay();
            $orderDate = CarbonImmutable::parse($locked->order_date)->startOfDay();

            if ($newDate->lt($orderDate)) {
                throw ValidationException::withMessages([
                    'expected_delivery_date' => 'The delivery date cannot be before the order date.',
                ]);
            }

            $oldDate = $locked->expected_delivery_date->toDateString();

            if ($oldDate === $newDate->toDateString()) {
                throw ValidationException::withMessages([
                    'expected_delivery_date' => 'The delivery date is unchanged.',
                ]);
            }

            $locked->forceFill(['expected_delivery_date' => $newDate->toDateString()])->save();

            $this->recordEvent(
                $locked,
                OrderEventType::DeliveryDateChanged,
                $oldDate,
                $newDate->toDateString(),
                null,
                $reason,
                $actor,
            );

            return $locked->fresh(['items', 'events']);
        });
    }

    /**
     * Cancel an order without touching its recorded payments.
     *
     * The whole receivable is reversed, so any payment already collected stays
     * in the ledger and becomes a customer credit / refund due. Refunding is a
     * separate operation through payment reversal.
     */
    public function cancel(StitchingOrder $order, string $reason, User $actor): StitchingOrder
    {
        $reason = trim($reason);

        if ($reason === '') {
            throw ValidationException::withMessages([
                'reason' => 'A cancellation reason is required.',
            ]);
        }

        return DB::transaction(function () use ($order, $reason, $actor) {
            $locked = StitchingOrder::forCompany((int) $order->company_id)->lockForUpdate()->findOrFail($order->id);

            if ($locked->isCancelled()) {
                throw ValidationException::withMessages([
                    'order' => 'The order is already cancelled.',
                ]);
            }

            if ($locked->isDelivered()) {
                throw ValidationException::withMessages([
                    'order' => 'A delivered order cannot be cancelled.',
                ]);
            }

            $fromStatus = $locked->production_status->value;
            $paid = $this->payments->paidTotal($locked);
            $waived = Money::max('0', Money::sub((string) $locked->total_amount, $paid));

            // Reverse the entire receivable. The payments are untouched, so a
            // paid order leaves the customer in credit (−paid) rather than
            // silently keeping their money against a cancelled order.
            if ($locked->contact !== null) {
                PartyBalance::apply($locked->contact, -Money::toFloat((string) $locked->total_amount));
            }

            $locked->forceFill([
                'production_status' => ProductionStatus::Cancelled,
                'cancelled_at' => now(),
                'cancellation_reason' => mb_substr($reason, 0, 255),
                'outstanding_balance' => '0.00',
            ])->save();

            $this->recordEvent($locked, OrderEventType::Cancelled, $fromStatus, ProductionStatus::Cancelled->value, [
                'paid_amount' => $paid,
                'waived_amount' => $waived,
                'refund_due' => $paid,
            ], $reason, $actor);

            return $locked->fresh(['items', 'events']);
        });
    }

    /**
     * Persist profiles the operator explicitly asked to save while taking an
     * order. The order snapshot is already written; this is a separate saved
     * profile and never feeds back into the order.
     *
     * @param  array<int, array<string, mixed>>  $prepared
     */
    private function saveRequestedProfiles(
        Company $company,
        Contact $contact,
        StitchingOrder $order,
        array $prepared,
        User $actor,
    ): void {
        foreach ($prepared as $item) {
            if (($item['save_profile_name'] ?? null) === null || $item['measurements'] === []) {
                continue;
            }

            $type = StitchingGarmentType::query()->findOrFail($item['garment_type_id']);
            $values = collect($item['measurements'])
                ->mapWithKeys(fn (array $row) => [$row['code'] => $row['value']])
                ->all();

            $this->measurements->saveCustomerProfile(
                $company,
                $contact,
                $type->id,
                $item['save_profile_name'],
                $this->settings->defaultUnit($company),
                $values,
                "Saved from stitching order {$order->order_number}",
                $actor->username ?? $actor->name,
            );
        }
    }

    private function resolveCustomer(int $contactId): Contact
    {
        $contact = Contact::query()->find($contactId);

        if ($contact === null) {
            throw ValidationException::withMessages([
                'customer_id' => 'The selected customer does not belong to the active company.',
            ]);
        }

        return $contact;
    }

    private function resolveTailor(Company $company, ?int $tailorId): ?User
    {
        if ($tailorId === null) {
            return null;
        }

        $tailor = $company->users()
            ->wherePivot('status', 'active')
            ->where('users.id', $tailorId)
            ->first();

        if ($tailor === null) {
            throw ValidationException::withMessages([
                'tailor_id' => 'The selected tailor is not an active member of this company.',
            ]);
        }

        return $tailor;
    }

    /**
     * Validate and price the garment lines. The backend is authoritative:
     * submitted totals are ignored and every line is recomputed here.
     *
     * Existing items of a now-inactive garment type are preserved verbatim:
     * their historical measurements must survive an edit of the rest of the
     * order. They can no longer be created, and removing one is explicit.
     *
     * @param  StitchingOrderItemData[]  $items
     * @param  array<int, StitchingOrderItem>  $preservedByType
     * @return array<int, array<string, mixed>>
     */
    private function prepareItems(?Contact $contact, array $items, array $preservedByType = []): array
    {
        $maxItems = (int) config('stitching.limits.max_items', 20);
        $maxQuantity = (int) config('stitching.limits.max_quantity', 999);

        if ($items === [] || count($items) > $maxItems) {
            throw ValidationException::withMessages([
                'items' => "An order needs between 1 and {$maxItems} garments.",
            ]);
        }

        $prepared = [];

        foreach ($items as $index => $item) {
            $type = StitchingGarmentType::query()->find($item->garmentTypeId);

            if ($type === null) {
                throw ValidationException::withMessages([
                    "items.{$index}.garment_type_id" => 'The selected garment type is not available for this company.',
                ]);
            }

            $preserved = $preservedByType[$type->id] ?? null;

            if (! $type->is_active) {
                if ($preserved === null) {
                    throw ValidationException::withMessages([
                        "items.{$index}.garment_type_id" => 'The selected garment type is not available for this company.',
                    ]);
                }

                $prepared[] = [
                    'garment_type_id' => $type->id,
                    'garment_name' => $preserved->garment_name,
                    'quantity' => $preserved->quantity,
                    'unit_price' => (string) $preserved->unit_price,
                    'additional_charges' => (string) $preserved->additional_charges,
                    'discount_amount' => (string) $preserved->discount_amount,
                    'line_total' => (string) $preserved->line_total,
                    'measurement_profile_id' => $preserved->measurement_profile_id,
                    'measurements' => $preserved->measurements ?? [],
                    'fabric_description' => $preserved->fabric_description,
                    'design_notes' => $preserved->design_notes,
                    'item_notes' => $preserved->item_notes,
                    'save_profile_name' => null,
                    'preserved_item_id' => $preserved->id,
                ];

                continue;
            }

            if ($item->quantity < 1 || $item->quantity > $maxQuantity) {
                throw ValidationException::withMessages([
                    "items.{$index}.quantity" => "The quantity must be between 1 and {$maxQuantity}.",
                ]);
            }

            $unitPrice = Money::of($item->unitPrice);
            $additional = Money::of($item->additionalCharges);
            $discount = Money::of($item->discountAmount);

            foreach (['unit_price' => $unitPrice, 'additional_charges' => $additional, 'discount_amount' => $discount] as $field => $amount) {
                if (Money::isNegative($amount)) {
                    throw ValidationException::withMessages([
                        "items.{$index}.{$field}" => 'Amounts cannot be negative.',
                    ]);
                }
            }

            $gross = Money::add(Money::mul($unitPrice, $item->quantity), $additional);

            if (Money::compare($discount, $gross) > 0) {
                throw ValidationException::withMessages([
                    "items.{$index}.discount_amount" => 'The line discount cannot exceed the line amount.',
                ]);
            }

            $lineTotal = Money::sub($gross, $discount);
            $profile = $this->resolveProfile($contact, $type, $item->measurementProfileId, $index);
            $snapshot = $this->measurements->snapshot($type, $item->measurements);

            $prepared[] = [
                'garment_type_id' => $type->id,
                'garment_name' => $type->name,
                'quantity' => $item->quantity,
                'unit_price' => $unitPrice,
                'additional_charges' => $additional,
                'discount_amount' => $discount,
                'line_total' => $lineTotal,
                'measurement_profile_id' => $profile?->id,
                'measurements' => $snapshot,
                'fabric_description' => $item->fabricDescription,
                'design_notes' => $item->designNotes,
                'item_notes' => $item->itemNotes,
                'save_profile_name' => $item->saveProfileName,
            ];
        }

        return $prepared;
    }

    private function resolveProfile(
        ?Contact $contact,
        StitchingGarmentType $type,
        ?int $profileId,
        int $index,
    ): ?StitchingMeasurementProfile {
        if ($profileId === null) {
            return null;
        }

        if ($contact === null) {
            throw ValidationException::withMessages([
                "items.{$index}.measurement_profile_id" => 'A saved profile needs a customer.',
            ]);
        }

        $profile = StitchingMeasurementProfile::query()
            ->where('contact_id', $contact->id)
            ->find($profileId);

        if ($profile === null) {
            throw ValidationException::withMessages([
                "items.{$index}.measurement_profile_id" => 'The measurement profile does not belong to this customer.',
            ]);
        }

        if ((int) $profile->garment_type_id !== (int) $type->id) {
            throw ValidationException::withMessages([
                "items.{$index}.measurement_profile_id" => 'The measurement profile belongs to a different garment type.',
            ]);
        }

        return $profile;
    }

    /**
     * @param  array<int, array<string, mixed>>  $prepared
     * @return array{0: string, 1: string, 2: ?string} [effective stitching, total, stored override]
     */
    private function totals(
        array $prepared,
        string $additionalCharges,
        string $discount,
        ?string $stitchingOverride = null,
    ): array {
        $additional = Money::of($additionalCharges);
        $discountMoney = Money::of($discount);
        $override = $stitchingOverride !== null && trim($stitchingOverride) !== ''
            ? Money::of($stitchingOverride)
            : null;

        if (Money::isNegative($additional) || Money::isNegative($discountMoney)) {
            throw ValidationException::withMessages([
                'additional_charges' => 'Order amounts cannot be negative.',
            ]);
        }

        if ($override !== null && Money::isNegative($override)) {
            throw ValidationException::withMessages([
                'stitching_charges_override' => 'The stitching charges cannot be negative.',
            ]);
        }

        // The garment lines are the default; a negotiated order-level price
        // replaces their sum but never the recorded line totals themselves.
        $stitching = $override ?? Money::sum(array_column($prepared, 'line_total'));
        $gross = Money::add($stitching, $additional);

        if (Money::compare($discountMoney, $gross) > 0) {
            throw ValidationException::withMessages([
                'discount' => 'The discount cannot exceed the order amount.',
            ]);
        }

        return [$stitching, Money::sub($gross, $discountMoney), $override];
    }

    private function deliveryDate(Company $company, CreateStitchingOrderData $data): CarbonImmutable
    {
        $orderDate = CarbonImmutable::parse($data->orderDate)->startOfDay();

        if ($data->priority === Priority::Custom) {
            if ($data->expectedDeliveryDate === null) {
                throw ValidationException::withMessages([
                    'expected_delivery_date' => 'Choose a delivery date for a custom order.',
                ]);
            }

            $date = CarbonImmutable::parse($data->expectedDeliveryDate)->startOfDay();

            if ($date->lt($orderDate)) {
                throw ValidationException::withMessages([
                    'expected_delivery_date' => 'The delivery date cannot be before the order date.',
                ]);
            }

            return $date;
        }

        $days = $data->priority === Priority::Urgent
            ? $this->settings->urgentWorkingDays($company)
            : $this->settings->standardWorkingDays($company);

        return $this->workingDays->addWorkingDays(
            $orderDate,
            $days,
            $this->settings->workingDays($company),
            $this->settings->holidays($company),
        );
    }

    /**
     * @param  array<string, mixed>  $prepared
     * @return array<string, mixed>
     */
    private function itemAttributes(array $prepared, int $index): array
    {
        return [
            'garment_type_id' => $prepared['garment_type_id'],
            'garment_name' => $prepared['garment_name'],
            'quantity' => $prepared['quantity'],
            'unit_price' => $prepared['unit_price'],
            'additional_charges' => $prepared['additional_charges'],
            'discount_amount' => $prepared['discount_amount'],
            'line_total' => $prepared['line_total'],
            'measurement_profile_id' => $prepared['measurement_profile_id'],
            'measurements' => $prepared['measurements'],
            'fabric_description' => $prepared['fabric_description'],
            'design_notes' => $prepared['design_notes'],
            'item_notes' => $prepared['item_notes'],
            'sort_order' => $index,
        ];
    }

    private function recordEvent(
        StitchingOrder $order,
        OrderEventType $type,
        ?string $from,
        ?string $to,
        ?array $meta,
        ?string $notes,
        User $actor,
    ): void {
        $order->events()->create([
            'type' => $type->value,
            'from_value' => $from !== null ? mb_substr($from, 0, 100) : null,
            'to_value' => $to !== null ? mb_substr($to, 0, 100) : null,
            'meta' => $meta,
            'notes' => $notes,
            'user_id' => $actor->id,
        ]);
    }
}
