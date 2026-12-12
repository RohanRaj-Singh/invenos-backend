<?php

namespace Tests\Feature\Lifecycle;

use App\Models\FinancialTransaction;
use App\Models\Sale;
use App\Models\User;
use App\Services\Lifecycle\RecordLifecycleService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SalePermanentDeleteTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_sale_with_cash_history_is_permanently_deleted_and_the_ledger_is_kept(): void
    {
        $user = User::create([
            'name' => 'Admin', 'username' => 'admin-'.uniqid(), 'email' => uniqid().'@example.test',
            'password' => 'password', 'role' => 'salesman', 'active' => true,
        ]);
        $sale = Sale::create([
            'invoice_number' => 'INV-PD-1', 'date' => now()->toDateString(),
            'customer_name' => 'Walk-in Customer', 'subtotal' => 200, 'discount' => 0, 'grand_total' => 200,
            'amount_paid' => 200, 'outstanding_balance' => 0, 'payment_status' => 'paid', 'created_by' => 'test',
        ]);
        $collection = FinancialTransaction::create([
            'direction' => 'in', 'type' => 'collection',
            'date' => now()->toDateString(), 'amount' => 200, 'method' => 'cash',
            'reference' => 'RCPT-INV-PD-1', 'linked_sale_id' => $sale->id,
            'source_type' => 'sale', 'source_id' => $sale->id, 'event_key' => 'sale-initial:'.$sale->id,
            'created_by' => 'test',
        ]);

        $lifecycle = app(RecordLifecycleService::class);
        $lifecycle->delete($sale, 'test delete', $user);
        $lifecycle->restore(Sale::withTrashed()->findOrFail($sale->id), $user);
        $lifecycle->delete($sale->fresh(), 'test delete again', $user);

        // Two cycles: original, reversal, restoration, reversal.
        $this->assertSame(4, FinancialTransaction::count());

        $lifecycle->permanentlyDelete(Sale::withTrashed()->findOrFail($sale->id), $user);

        $this->assertDatabaseMissing('sales', ['id' => $sale->id]);
        $this->assertSame(4, FinancialTransaction::count(), 'the ledger is preserved');
        $this->assertSame(
            0,
            FinancialTransaction::whereNotNull('linked_sale_id')->count(),
            'only the document reference is detached',
        );
        $this->assertDatabaseHas('financial_transactions', [
            'id' => $collection->id,
            'amount' => 200,
            'source_type' => 'sale',
            'source_id' => $sale->id,
        ]);
    }
}
