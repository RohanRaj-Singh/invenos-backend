<?php

namespace App\Domains\Staff\Services;

use App\Domains\Ledger\CashLedgerService;
use App\Models\FinancialTransaction;
use App\Models\StaffLedgerEntry;
use App\Models\StaffProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Staff financial history.
 *
 * One cash source of truth: every staff cash movement is a financial_transactions
 * row (contact_id stays null so commercial party ledgers are not corrupted).
 * This service owns the non-cash earned side and classifies settlements.
 *
 * Balance: credit increases what the business owes the staff member (payable),
 * debit increases what the staff member owes the business (advance).
 */
class StaffLedgerService
{
    public function __construct(
        private readonly CashLedgerService $cash,
    ) {}

    public function record(StaffProfile $staff, array $data, User $actor): StaffLedgerEntry
    {
        $entryType = in_array($data['entry_type'] ?? null, StaffLedgerEntry::ENTRY_TYPES, true)
            ? $data['entry_type']
            : 'other';
        $kind = $data['kind'] ?? 'earned';

        if (! in_array($kind, ['earned', 'paid', 'advance', 'returned'], true)) {
            throw ValidationException::withMessages(['kind' => 'Choose a valid entry kind.']);
        }

        // Only the approved business combinations exist. Without this, the
        // ledger accepts impossible pairs such as salary + advance.
        if (! in_array([$entryType, $kind], StaffLedgerEntry::allowedPairs(), true)) {
            throw ValidationException::withMessages([
                'kind' => 'This combination of entry type and kind is not allowed.',
            ]);
        }

        $amount = round((float) ($data['amount'] ?? 0), 2);

        if ($amount <= 0) {
            throw ValidationException::withMessages(['amount' => 'Amount must be greater than zero.']);
        }

        $eventKey = trim((string) ($data['event_key'] ?? '')) ?: null;
        $date = $data['date'] ?? now()->toDateString();

        return DB::transaction(function () use ($staff, $data, $actor, $entryType, $kind, $amount, $eventKey, $date) {
            $locked = StaffProfile::forCompany((int) $staff->company_id)
                ->lockForUpdate()
                ->findOrFail($staff->id);

            if ($eventKey !== null) {
                $existing = StaffLedgerEntry::forCompany((int) $locked->company_id)
                    ->where('event_key', $eventKey)
                    ->first();

                if ($existing !== null) {
                    return $existing;
                }
            }

            // Money owed to staff (earned, cash returned) credits them; money
            // given to them (payment, advance) debits them.
            $direction = in_array($kind, ['earned', 'returned'], true) ? 'credit' : 'debit';

            $entry = StaffLedgerEntry::create([
                'company_id' => $locked->company_id,
                'staff_profile_id' => $locked->id,
                'entry_type' => $entryType,
                'kind' => $kind,
                'direction' => $direction,
                'amount' => $amount,
                'date' => $date,
                'description' => $data['description'] ?? null,
                'reference_type' => $data['reference_type'] ?? null,
                'reference_id' => $data['reference_id'] ?? null,
                'event_key' => $eventKey,
                'created_by' => $actor->id,
                'notes' => $data['notes'] ?? null,
            ]);

            // A caller that already owns the cash posting (for example a salary
            // expense) passes its id: link it, never post a second one.
            $existingCashId = ! empty($data['financial_transaction_id'])
                ? (int) $data['financial_transaction_id']
                : null;

            if ($existingCashId !== null) {
                $cash = FinancialTransaction::forCompany((int) $locked->company_id)->findOrFail($existingCashId);
                $entry->forceFill(['financial_transaction_id' => $cash->id])->save();
            } elseif (in_array($kind, ['paid', 'advance', 'returned'], true)) {
                $isCashIn = $kind === 'returned';

                $result = $this->cash->record([
                    'contact_id' => null,
                    'direction' => $isCashIn ? 'in' : 'out',
                    'type' => $isCashIn ? 'collection' : 'payout',
                    'date' => $entry->date->format('Y-m-d'),
                    'amount' => $amount,
                    'method' => $data['method'] ?? 'cash',
                    'reference' => $data['reference'] ?? ('STF-'.$entry->id),
                    'description' => $entry->description
                        ?: ucfirst($entryType).' '.$kind.' for '.$locked->display_name,
                    'source_type' => 'staff',
                    'source_id' => $entry->id,
                    'event_key' => 'staff-cash:'.$entry->id,
                    'created_by' => $actor->username ?? $actor->name,
                    'collected_by_id' => $actor->id,
                ]);

                $entry->forceFill(['financial_transaction_id' => $result['transaction']->id])->save();
            }

            return $entry->fresh(['staff', 'createdBy', 'financialTransaction']);
        });
    }

    /**
     * Reverse an entry with a compensating entry (and its cash row, if any).
     */
    public function reverse(StaffLedgerEntry $entry, User $actor, ?string $reason = null): StaffLedgerEntry
    {
        return DB::transaction(function () use ($entry, $actor, $reason) {
            $locked = StaffLedgerEntry::forCompany((int) $entry->company_id)
                ->lockForUpdate()
                ->findOrFail($entry->id);

            if ($locked->kind === 'reversal' || $locked->reversal_of_id !== null) {
                throw ValidationException::withMessages(['entry' => 'A reversal cannot be reversed.']);
            }

            if ($locked->reversed_at !== null) {
                throw ValidationException::withMessages(['entry' => 'This entry has already been reversed.']);
            }

            if ($locked->financial_transaction_id !== null) {
                $cash = FinancialTransaction::forCompany((int) $locked->company_id)
                    ->find($locked->financial_transaction_id);

                if ($cash !== null) {
                    if ($cash->reversed_at !== null) {
                        throw ValidationException::withMessages(['entry' => 'The cash side is already reversed.']);
                    }

                    $this->cash->reverse($cash, $reason ?: 'Staff ledger entry reversed', $actor->username ?? $actor->name);
                }
            }

            $reversal = StaffLedgerEntry::create([
                'company_id' => $locked->company_id,
                'staff_profile_id' => $locked->staff_profile_id,
                'entry_type' => $locked->entry_type,
                'kind' => 'reversal',
                'direction' => $locked->direction === 'credit' ? 'debit' : 'credit',
                'amount' => $locked->amount,
                'date' => now()->toDateString(),
                'description' => 'Reversal: '.($reason ?: ($locked->description ?: 'staff entry')),
                'reference_type' => $locked->reference_type,
                'reference_id' => $locked->reference_id,
                'event_key' => 'staff-reversal:'.$locked->id,
                'created_by' => $actor->id,
                'reversal_of_id' => $locked->id,
            ]);

            $locked->forceFill(['reversed_at' => now()])->save();

            return $reversal;
        });
    }

    /**
     * Current position for one staff member.
     *
     * @return array{balance: float, payable: float, advance_receivable: float, by_type: array, entries: int}
     */
    public function summary(StaffProfile $staff): array
    {
        $entries = StaffLedgerEntry::forCompany((int) $staff->company_id)
            ->where('staff_profile_id', $staff->id)
            ->get();

        $balance = round((float) $entries->sum(fn (StaffLedgerEntry $entry) => $entry->signedAmount()), 2);
        $kinds = $entries->keyBy('id')->map(fn (StaffLedgerEntry $entry) => $entry->kind);

        $byType = [];

        foreach (StaffLedgerEntry::ENTRY_TYPES as $type) {
            $bucket = ['earned' => 0.0, 'paid' => 0.0, 'advance' => 0.0, 'returned' => 0.0];

            foreach ($entries->where('entry_type', $type) as $entry) {
                // A reversal nets against the bucket of the row it reverses.
                $kind = $entry->kind === 'reversal'
                    ? ($kinds[$entry->reversal_of_id] ?? 'reversal')
                    : $entry->kind;
                $signed = $entry->signedAmount();

                match ($kind) {
                    'earned' => $bucket['earned'] += $signed,
                    'paid' => $bucket['paid'] -= $signed,
                    'advance' => $bucket['advance'] -= $signed,
                    'returned' => $bucket['returned'] += $signed,
                    default => null,
                };
            }

            $bucket = array_map(fn (float $value) => round($value, 2), $bucket);
            $bucket['outstanding'] = round($bucket['earned'] - $bucket['paid'], 2);
            $byType[$type] = $bucket;
        }

        return [
            'balance' => $balance,
            // Positive: the business owes the staff member.
            'payable' => round(max(0, $balance), 2),
            // Positive: the staff member holds an unreturned advance.
            'advance_receivable' => round(max(0, -$balance), 2),
            'by_type' => $byType,
            'entries' => $entries->count(),
        ];
    }

    /**
     * Statement with an opening balance, running balance and period totals.
     */
    public function statement(StaffProfile $staff, ?string $from = null, ?string $to = null): array
    {
        $from = $from ?: '2000-01-01';
        $to = $to ?: now()->toDateString();

        $before = StaffLedgerEntry::forCompany((int) $staff->company_id)
            ->where('staff_profile_id', $staff->id)
            ->where('date', '<', $from)
            ->get();

        $opening = round((float) $before->sum(fn (StaffLedgerEntry $entry) => $entry->signedAmount()), 2);
        $balance = $opening;

        $rows = StaffLedgerEntry::forCompany((int) $staff->company_id)
            ->where('staff_profile_id', $staff->id)
            ->whereBetween('date', [$from, $to])
            ->with(['createdBy:id,name', 'financialTransaction:id,reference,method,direction'])
            ->orderBy('date')->orderBy('id')
            ->get()
            ->map(function (StaffLedgerEntry $entry) use (&$balance) {
                $balance += $entry->signedAmount();

                return [
                    'id' => $entry->id,
                    'date' => $entry->date?->format('Y-m-d'),
                    'entry_type' => $entry->entry_type,
                    'kind' => $entry->kind,
                    'direction' => $entry->direction,
                    'amount' => (float) $entry->amount,
                    'balance' => round($balance, 2),
                    'description' => $entry->description,
                    'reference' => $entry->financialTransaction?->reference,
                    'method' => $entry->financialTransaction?->method,
                    'reversed_at' => $entry->reversed_at,
                    'reversal_of_id' => $entry->reversal_of_id,
                    'created_by' => $entry->createdBy?->name,
                ];
            })
            ->all();

        return [
            'period' => ['from' => $from, 'to' => $to],
            'opening_balance' => $opening,
            'closing_balance' => round($balance, 2),
            'rows' => $rows,
        ];
    }

    /**
     * Net balances for many staff members in one grouped query.
     *
     * @param  int[]  $staffIds
     * @return array<int, float> staff id => balance (positive = business owes)
     */
    public function netBalances(array $staffIds): array
    {
        if ($staffIds === []) {
            return [];
        }

        return StaffLedgerEntry::forCompany((int) app(\App\Domains\Company\Services\CompanyScope::class)->requireId())
            ->whereIn('staff_profile_id', $staffIds)
            ->selectRaw("staff_profile_id, COALESCE(SUM(CASE WHEN direction = 'credit' THEN amount ELSE -amount END), 0) as net")
            ->groupBy('staff_profile_id')
            ->pluck('net', 'staff_profile_id')
            ->map(fn ($value) => round((float) $value, 2))
            ->all();
    }

    /**
     * Company-wide position as of a date. Payable and advance are kept apart
     * per staff member so one person's advance never hides another's payable.
     *
     * @return array{payable: float, advance: float}
     */
    public function positionAsOf(int $companyId, string $asOf): array
    {
        if ($companyId <= 0) {
            return ['payable' => 0.0, 'advance' => 0.0];
        }

        $nets = StaffLedgerEntry::forCompany($companyId)
            ->where('date', '<=', $asOf)
            ->selectRaw("staff_profile_id, SUM(CASE WHEN direction = 'credit' THEN amount ELSE -amount END) as net")
            ->groupBy('staff_profile_id')
            ->pluck('net', 'staff_profile_id');

        $payable = 0.0;
        $advance = 0.0;

        foreach ($nets as $net) {
            $value = (float) $net;
            $value >= 0 ? $payable += $value : $advance += -$value;
        }

        return ['payable' => round($payable, 2), 'advance' => round($advance, 2)];
    }

    /**
     * Accrued staff cost for reports (earned amounts net of reversals).
     * Payments are settlements and are never a second expense.
     */
    public function expenseBetween(int $companyId, string $from, string $to): float
    {
        if ($companyId <= 0) {
            return 0.0;
        }

        $earned = (float) StaffLedgerEntry::forCompany($companyId)
            ->whereBetween('date', [$from, $to])
            ->where('kind', 'earned')
            ->where('direction', 'credit')
            ->sum('amount');

        $reversed = (float) DB::table('staff_ledger_entries as r')
            ->join('staff_ledger_entries as o', 'o.id', '=', 'r.reversal_of_id')
            ->where('r.company_id', $companyId)
            ->where('r.kind', 'reversal')
            ->where('r.direction', 'debit')
            ->where('o.kind', 'earned')
            ->whereBetween('r.date', [$from, $to])
            ->sum('r.amount');

        return round($earned - $reversed, 2);
    }
}
