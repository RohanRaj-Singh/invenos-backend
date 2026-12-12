<?php

namespace Tests\Feature\Ledger;

use App\Domains\Ledger\CashLedgerService;
use App\Domains\Ledger\PartyBalance;
use App\Domains\Reports\Services\DashboardReportService;
use App\Models\Contact;
use App\Models\FinancialTransaction;
use App\Models\Sale;
use App\Models\User;
use App\Services\Lifecycle\RecordLifecycleService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * The cash ledger across repeated document delete/restore cycles.
 *
 * A restore must undo exactly the newest reversal once, so the net collection
 * returns to its original amount instead of stacking duplicates.
 */
class LedgerLifecycleTest extends TestCase
{
    use RefreshDatabase;

    private Sale $sale;

    private Contact $contact;

    protected function setUp(): void
    {
        parent::setUp();

        $this->sale = Sale::create([
            'invoice_number' => 'INV-LEDGER-1', 'date' => now()->toDateString(),
            'subtotal' => 200, 'discount' => 0, 'grand_total' => 200,
            'amount_paid' => 0, 'outstanding_balance' => 200, 'payment_status' => 'unpaid',
            'created_by' => 'test',
        ]);

        $this->contact = Contact::create([
            'name' => 'Customer', 'phone' => '0300-1', 'roles' => ['customer'], 'type' => 'person',
        ]);
    }

    public function test_repeated_delete_restore_cycles_keep_one_active_collection(): void
    {
        $this->seedCollection($this->contact);

        for ($cycle = 1; $cycle <= 2; $cycle++) {
            $this->ledger()->reverseForDocument('linked_sale_id', $this->sale->id, $this->contact, 'Sale deleted', 'test');
            $this->ledger()->repostForDocument('linked_sale_id', $this->sale->id, $this->contact, 'test');
        }

        $this->assertSame(200.0, $this->netForSale());
        $this->assertSame(
            2,
            FinancialTransaction::whereNotNull('restoration_of_id')->count(),
            'one restoration per reversal, not per reversed row',
        );
        $this->assertSame(
            FinancialTransaction::whereNotNull('reversal_of_id')->count(),
            FinancialTransaction::whereNotNull('restoration_of_id')->count(),
        );
        $this->assertEqualsWithDelta(-200.0, (float) $this->contact->fresh()->current_balance, 0.001);
    }

    public function test_delete_restore_delete_leaves_zero_active_collection(): void
    {
        $this->seedCollection($this->contact);

        $this->ledger()->reverseForDocument('linked_sale_id', $this->sale->id, $this->contact, 'Sale deleted', 'test');
        $this->ledger()->repostForDocument('linked_sale_id', $this->sale->id, $this->contact, 'test');
        $this->ledger()->reverseForDocument('linked_sale_id', $this->sale->id, $this->contact, 'Sale deleted', 'test');

        $this->assertSame(0.0, $this->netForSale());
        $this->assertEqualsWithDelta(0.0, (float) $this->contact->fresh()->current_balance, 0.001);
    }

    public function test_repost_is_idempotent_without_a_new_reversal(): void
    {
        $this->seedCollection($this->contact);
        $this->ledger()->reverseForDocument('linked_sale_id', $this->sale->id, $this->contact, 'Sale deleted', 'test');
        $this->assertEquals(1, $this->ledger()->repostForDocument('linked_sale_id', $this->sale->id, $this->contact, 'test'));

        $rowsBefore = FinancialTransaction::count();

        $this->assertSame(0, $this->ledger()->repostForDocument('linked_sale_id', $this->sale->id, $this->contact, 'test'));
        $this->assertSame($rowsBefore, FinancialTransaction::count());
        $this->assertSame(200.0, $this->netForSale());
    }

    public function test_a_legacy_restoration_is_not_extended(): void
    {
        $original = $this->seedCollection($this->contact);
        $this->ledger()->reverseForDocument('linked_sale_id', $this->sale->id, $this->contact, 'Sale deleted', 'test');

        // A restoration written by the old code: no link, only an event key.
        FinancialTransaction::create([
            'contact_id' => $this->contact->id,
            'direction' => 'in', 'type' => 'collection', 'date' => now()->toDateString(),
            'amount' => 200, 'method' => 'cash', 'reference' => 'RESTORE-RCPT-INV-1',
            'linked_sale_id' => $this->sale->id, 'source_type' => 'sale', 'source_id' => $this->sale->id,
            'event_key' => 'restore:'.$original->id.':20260101120000', 'created_by' => 'test',
        ]);

        $this->assertSame(0, $this->ledger()->repostForDocument('linked_sale_id', $this->sale->id, $this->contact, 'test'));
        $this->assertSame(200.0, $this->netForSale());
        $this->assertSame(0, FinancialTransaction::whereNotNull('restoration_of_id')->count());
    }

    public function test_multiple_cash_rows_are_each_restored_once(): void
    {
        $this->seedCollection($this->contact, '200', 'collection');
        $this->seedCollection($this->contact, '100', 'advance');

        $this->ledger()->reverseForDocument('linked_sale_id', $this->sale->id, $this->contact, 'Sale deleted', 'test');
        $this->assertEquals(2, $this->ledger()->repostForDocument('linked_sale_id', $this->sale->id, $this->contact, 'test'));
        $this->assertSame(0, $this->ledger()->repostForDocument('linked_sale_id', $this->sale->id, $this->contact, 'test'));

        $this->assertSame(200.0, $this->netForSale('collection'));
        $this->assertSame(100.0, $this->netForSale('advance'));
    }

    public function test_payment_mix_nets_reversals_per_method(): void
    {
        $this->seedCollection($this->contact, '200', 'collection', 'cash');
        $this->seedCollection($this->contact, '300', 'collection', 'card');

        $cash = FinancialTransaction::where('method', 'cash')->firstOrFail();
        $this->ledger()->reverse($cash, 'Corrected', 'test');

        $mix = collect($this->report()->paymentMix(now()->toDateString(), now()->toDateString()))
            ->pluck('value', 'label')->all();

        $this->assertEqualsWithDelta(['Card' => 300.0], $mix, 0.001);

        $this->ledger()->repostForDocument('linked_sale_id', $this->sale->id, $this->contact, 'test');

        $mix = collect($this->report()->paymentMix(now()->toDateString(), now()->toDateString()))
            ->pluck('value', 'label')->all();

        $this->assertEqualsWithDelta(['Cash' => 200.0, 'Card' => 300.0], $mix, 0.001);
    }

    public function test_payment_mix_respects_the_date_range(): void
    {
        $this->cashRowOn('2026-12-01', 'in', 'cash', 200);
        $this->cashRowOn('2026-12-02', 'out', 'cash', 200);

        $day1 = collect($this->report()->paymentMix('2026-12-01', '2026-12-01'))->pluck('value', 'label')->all();
        $day2 = collect($this->report()->paymentMix('2026-12-02', '2026-12-02'))->pluck('value', 'label')->all();
        $both = collect($this->report()->paymentMix('2026-12-01', '2026-12-02'))->pluck('value', 'label')->all();

        $this->assertEqualsWithDelta(['Cash' => 200.0], $day1, 0.001);
        $this->assertEqualsWithDelta(['Cash' => -200.0], $day2, 0.001);
        // The two rows net to zero and zero rows are not charted.
        $this->assertSame([], $both);
    }

    public function test_soft_deleting_a_sale_removes_it_from_the_collection_mix(): void
    {
        $user = $this->adminUser();
        $this->seedCollection($this->contact);

        $mix = fn (): array => collect($this->report()->paymentMix(now()->toDateString(), now()->toDateString()))
            ->pluck('value', 'label')->all();

        $this->assertEqualsWithDelta(['Cash' => 200.0], $mix(), 0.001);

        app(RecordLifecycleService::class)->delete($this->sale, 'no longer needed', $user);

        $this->assertSame([], $mix(), 'a soft-deleted sale must not count as collected');

        app(RecordLifecycleService::class)->restore(Sale::withTrashed()->findOrFail($this->sale->id), $user);

        $this->assertEqualsWithDelta(['Cash' => 200.0], $mix(), 0.001);
    }

    public function test_the_audit_reports_duplicated_restorations_without_changing_them(): void
    {
        $original = $this->seedCollection($this->contact);
        $this->ledger()->reverseForDocument('linked_sale_id', $this->sale->id, $this->contact, 'Sale deleted', 'test');

        foreach (['20260101120000', '20260101120500'] as $stamp) {
            FinancialTransaction::create([
                'contact_id' => $this->contact->id,
                'direction' => 'in', 'type' => 'collection', 'date' => now()->toDateString(),
                'amount' => 200, 'method' => 'cash', 'reference' => 'RESTORE-RCPT-INV-1',
                'linked_sale_id' => $this->sale->id, 'source_type' => 'sale', 'source_id' => $this->sale->id,
                'event_key' => 'restore:'.$original->id.':'.$stamp, 'created_by' => 'test',
            ]);
        }

        $rowsBefore = FinancialTransaction::count();

        $this->artisan('invenos:ledger-audit')
            ->expectsOutputToContain('Potential duplicates found')
            ->assertExitCode(1);

        $this->assertSame($rowsBefore, FinancialTransaction::count());
    }

    private function ledger(): CashLedgerService
    {
        return app(CashLedgerService::class);
    }

    private function adminUser(): User
    {
        return User::create([
            'name' => 'Admin',
            'username' => 'admin-'.uniqid(),
            'email' => uniqid().'@example.test',
            'password' => 'password',
            'role' => 'salesman',
            'active' => true,
        ]);
    }

    private function report(): DashboardReportService
    {
        return app(DashboardReportService::class);
    }

    /** A sale's initial cash row plus the balance it moves. */
    private function seedCollection(
        Contact $contact,
        string $amount = '200',
        string $type = 'collection',
        string $method = 'cash',
    ): FinancialTransaction {
        PartyBalance::applyCash($contact, $type, (float) $amount);

        return $this->ledger()->record([
            'contact_id' => $contact->id,
            'direction' => 'in',
            'type' => $type,
            'date' => now()->toDateString(),
            'amount' => $amount,
            'method' => $method,
            'reference' => 'RCPT-INV-1',
            'description' => 'Initial payment',
            'linked_sale_id' => $this->sale->id,
            'source_type' => 'sale',
            'source_id' => $this->sale->id,
            'event_key' => 'test:'.$type.':'.$method,
            'created_by' => 'test',
        ])['transaction'];
    }

    private function cashRowOn(string $date, string $direction, string $method, float $amount): void
    {
        FinancialTransaction::create([
            'contact_id' => $this->contact->id,
            'direction' => $direction,
            'type' => 'collection',
            'date' => $date,
            'amount' => $amount,
            'method' => $method,
            'reference' => 'TEST-'.$date.'-'.$direction,
            'created_by' => 'test',
        ]);
    }

    /** Net cash (in minus out) attached to the test sale. */
    private function netForSale(?string $type = null): float
    {
        return (float) FinancialTransaction::where('linked_sale_id', $this->sale->id)
            ->when($type !== null, fn ($query) => $query->where('type', $type))
            ->get()
            ->reduce(
                fn (float $carry, FinancialTransaction $row) => $carry
                    + ($row->direction === 'in' ? (float) $row->amount : -(float) $row->amount),
                0.0,
            );
    }
}
