<?php

namespace App\Console\Commands;

use App\Models\FinancialTransaction;
use Illuminate\Console\Command;

/**
 * Read-only audit of reversal/restoration chains in the cash ledger.
 *
 * It never writes: duplicated restorations are reported with their
 * relationships so a financial correction can be reviewed separately.
 */
class LedgerAuditCommand extends Command
{
    protected $signature = 'invenos:ledger-audit
        {--company= : Limit to one company id}';

    protected $description = 'Read-only report of reversed/restored cash rows and possible duplicates';

    public function handle(): int
    {
        $companyId = $this->option('company') !== null ? (int) $this->option('company') : null;

        $rows = FinancialTransaction::query()
            ->when($companyId !== null, fn ($query) => $query->where('company_id', $companyId))
            ->orderBy('id')
            ->get();

        if ($companyId !== null) {
            $this->line("Company scope: #{$companyId}");
        }

        $this->line('Rows: '.$rows->count());

        $negative = $rows->filter(fn (FinancialTransaction $row) => (float) $row->amount < 0);
        $this->table(['Check', 'Count', 'Detail'], [
            [
                'Negative amounts (convention is positive amount + direction)',
                $negative->count(),
                $negative->take(5)->map(fn ($row) => "#{$row->id} {$row->amount}")->implode(', '),
            ],
        ]);

        $byId = $rows->keyBy('id');

        // Restorations written before the link existed only carry their event key.
        $legacyRestorations = [];
        foreach ($rows as $row) {
            if ($row->restoration_of_id === null && preg_match('/^restore:(\d+):/', (string) $row->event_key, $match)) {
                $legacyRestorations[(int) $match[1]][] = $row;
            }
        }

        $linked = $rows->whereNotNull('restoration_of_id')->groupBy('restoration_of_id');

        $reversals = $rows->whereNotNull('reversal_of_id');
        $duplicates = [];

        foreach ($reversals as $reversal) {
            $legacy = $legacyRestorations[$reversal->reversal_of_id] ?? [];
            $new = $linked[$reversal->id] ?? collect();
            $total = count($legacy) + $new->count();

            if ($total > 1) {
                $duplicates[] = [
                    $reversal->id,
                    "reversal #{$reversal->id} of original #{$reversal->reversal_of_id}",
                    $legacy ? 'legacy: '.implode(', ', array_map(fn ($row) => '#'.$row->id, $legacy)) : '',
                    $new->isNotEmpty() ? 'linked: '.$new->pluck('id')->map(fn ($id) => '#'.$id)->implode(', ') : '',
                    $total,
                ];
            }
        }

        $this->line('');
        $this->line('Reversals: '.$reversals->count().' · Restorations: '.($rows->whereNotNull('restoration_of_id')->count() + array_sum(array_map('count', $legacyRestorations))));

        $this->table(
            ['Reversal', 'Relationship', 'Legacy restoration', 'Linked restoration', 'Restorations'],
            $duplicates,
        );

        $orphans = [];
        foreach ($legacyRestorations as $targetId => $legacy) {
            if (! $byId->has($targetId)) {
                $orphans[] = ['legacy', implode(', ', array_map(fn ($row) => '#'.$row->id, $legacy)), "target #{$targetId} missing"];
            }
        }
        foreach ($rows->whereNotNull('restoration_of_id') as $row) {
            if (! $byId->has($row->restoration_of_id)) {
                $orphans[] = ['linked', '#'.$row->id, "reversal #{$row->restoration_of_id} missing"];
            }
        }

        if ($orphans !== []) {
            $this->table(['Kind', 'Rows', 'Problem'], $orphans);
        }

        // Net cash per document, for documents that have reversals/restorations.
        $documentKey = fn (FinancialTransaction $row): string => $row->linked_sale_id !== null ? "sale:{$row->linked_sale_id}"
            : ($row->linked_purchase_id !== null ? "purchase:{$row->linked_purchase_id}"
            : ($row->source_type !== null ? "{$row->source_type}:{$row->source_id}" : 'unlinked'));

        $chained = [];
        foreach ($rows as $row) {
            if ($row->reversal_of_id === null && $row->restoration_of_id === null && ! isset($legacyRestorations[$row->id])) {
                continue;
            }

            $chained[$documentKey($row)] = true;
        }

        $documents = [];
        foreach ($rows as $row) {
            $key = $documentKey($row);
            if (! isset($chained[$key])) {
                continue;
            }

            $documents[$key] ??= ['rows' => 0, 'net' => 0.0];
            $documents[$key]['rows']++;
            $documents[$key]['net'] += $row->direction === 'in' ? (float) $row->amount : -(float) $row->amount;
        }

        ksort($documents);

        $this->table(
            ['Document', 'Cash rows', 'Net movement'],
            collect($documents)->map(fn (array $doc, string $key) => [$key, $doc['rows'], number_format($doc['net'], 2)])
                ->values()->all(),
        );

        if ($duplicates === [] && $orphans === [] && $negative->isEmpty()) {
            $this->info('No duplicated restorations or ledger anomalies found.');

            return self::SUCCESS;
        }

        $this->warn('Potential duplicates found. Review before any financial correction; nothing was changed.');

        return self::FAILURE;
    }
}
