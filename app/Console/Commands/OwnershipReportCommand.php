<?php

namespace App\Console\Commands;

use App\Domains\Company\Services\ProductOwnershipEvidence;
use Illuminate\Console\Command;

class OwnershipReportCommand extends Command
{
    protected $signature = 'inventory:ownership-report {--product= : Report a single product id} {--json : Emit machine-readable JSON}';

    protected $description = 'Report the evidence and verdict for company ownership of every product';

    public function handle(ProductOwnershipEvidence $evidence): int
    {
        $productId = $this->option('product') !== null ? (int) $this->option('product') : null;
        $rows = $evidence->collect($productId);

        if ($this->option('json')) {
            $this->line(json_encode(array_values($rows), JSON_PRETTY_PRINT));

            return $evidence->hasConflicts($rows) ? self::FAILURE : self::SUCCESS;
        }

        $summary = [ProductOwnershipEvidence::ASSIGN => 0, ProductOwnershipEvidence::SPLIT => 0, ProductOwnershipEvidence::TEMPLATE => 0, ProductOwnershipEvidence::CONFLICT => 0];
        $table = [];

        foreach ($rows as $row) {
            $summary[$row['verdict']]++;
            $table[] = [
                $row['product_id'],
                $row['sku'] ?? '—',
                mb_strimwidth((string) $row['name'], 0, 34, '…'),
                $row['verdict'],
                $this->companyList($row),
                $row['conflicts'] === [] ? '—' : mb_strimwidth(implode('; ', $row['conflicts']), 0, 46, '…'),
            ];
        }

        $this->table(['ID', 'SKU', 'Product', 'Verdict', 'Companies', 'Conflicts'], $table);

        $this->newLine();
        $this->line(sprintf(
            'assign: %d · split: %d · template: %d · conflict: %d',
            $summary[ProductOwnershipEvidence::ASSIGN],
            $summary[ProductOwnershipEvidence::SPLIT],
            $summary[ProductOwnershipEvidence::TEMPLATE],
            $summary[ProductOwnershipEvidence::CONFLICT],
        ));

        if ($evidence->hasConflicts($rows)) {
            $this->error('Conflicts must be resolved before ownership can be migrated.');

            return self::FAILURE;
        }

        $this->info('No conflicts. Safe to plan the ownership migration.');

        return self::SUCCESS;
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function companyList(array $row): string
    {
        if ($row['companies'] === []) {
            return '—';
        }

        return implode(', ', array_map(
            fn ($companyId, $count) => "c{$companyId}×{$count}",
            array_keys($row['companies']),
            $row['companies'],
        ));
    }
}
