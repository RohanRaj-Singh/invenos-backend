<?php

namespace App\Domains\Stitching\Services;

use App\Domains\Stitching\Enums\ProductionStatus;
use App\Domains\Stitching\Exceptions\InvalidStitchingTransition;

class StitchingWorkflow
{
    /** @return ProductionStatus[] */
    public function transitionsFrom(ProductionStatus $from): array
    {
        $configured = (array) config("stitching.workflow.{$from->value}", []);

        return array_values(array_filter(array_map(
            fn (string $status) => ProductionStatus::tryFrom($status),
            $configured,
        )));
    }

    public function canTransition(ProductionStatus $from, ProductionStatus $to): bool
    {
        return $from !== $to && in_array($to, $this->transitionsFrom($from), true);
    }

    public function assertTransition(
        ProductionStatus $from,
        ProductionStatus $to,
        bool $override = false,
        ?string $reason = null,
    ): void {
        if ($from === $to) {
            throw new InvalidStitchingTransition('The order is already in this status.');
        }

        if ($to === ProductionStatus::Cancelled) {
            throw new InvalidStitchingTransition('Use the cancel action to cancel an order.');
        }

        if ($this->canTransition($from, $to)) {
            return;
        }

        if (! $override) {
            throw new InvalidStitchingTransition(
                "Cannot move an order from {$from->label()} to {$to->label()}."
            );
        }

        if ($from->isTerminal()) {
            throw new InvalidStitchingTransition("A {$from->label()} order cannot be reopened.");
        }

        if (trim((string) $reason) === '') {
            throw new InvalidStitchingTransition('An override requires a reason.');
        }
    }

    /** @return array<string, array{label: string, to: array<int, array{value: string, label: string}>}> */
    public function graph(): array
    {
        $graph = [];

        foreach (ProductionStatus::cases() as $status) {
            $graph[$status->value] = [
                'label' => $status->label(),
                'to' => array_map(
                    fn (ProductionStatus $next) => ['value' => $next->value, 'label' => $next->label()],
                    $this->transitionsFrom($status),
                ),
            ];
        }

        return $graph;
    }
}
