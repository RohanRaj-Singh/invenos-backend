<?php

namespace Tests\Feature\Lifecycle;

use App\Models\Contact;
use App\Models\FinancialTransaction;
use App\Models\Sale;
use App\Models\User;
use App\Services\Lifecycle\RecordLifecycleService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SalePermanentDeleteTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_sale_with_cash_history_cannot_be_permanently_deleted(): void
    {
        $user = User::create([
            'name' => 'Admin', 'username' => 'admin-'.uniqid(), 'email' => uniqid().'@example.test',
            'password' => 'password', 'role' => 'salesman', 'active' => true,
        ]);
        $customer = Contact::create([
            'name' => 'Customer', 'phone' => '0300-1', 'roles' => ['customer'], 'type' => 'person',
        ]);
        $sale = Sale::create([
            'invoice_number' => 'INV-PD-1', 'date' => now()->toDateString(), 'customer_id' => $customer->id,
            'customer_name' => $customer->name, 'subtotal' => 200, 'discount' => 0, 'grand_total' => 200,
            'amount_paid' => 200, 'outstanding_balance' => 0, 'payment_status' => 'paid', 'created_by' => 'test',
        ]);
        FinancialTransaction::create([
            'contact_id' => $customer->id, 'direction' => 'in', 'type' => 'collection',
            'date' => now()->toDateString(), 'amount' => 200, 'method' => 'cash',
            'reference' => 'RCPT-INV-PD-1', 'linked_sale_id' => $sale->id,
            'source_type' => 'sale', 'source_id' => $sale->id, 'event_key' => 'sale-initial:'.$sale->id,
            'created_by' => 'test',
        ]);

        $lifecycle = app(RecordLifecycleService::class);
        $lifecycle->delete($sale, 'test delete', $user);

        try {
            $lifecycle->permanentlyDelete(Sale::withTrashed()->findOrFail($sale->id), $user);
            $this->fail('Permanent delete should have been refused for a sale with cash history.');
        } catch (\Throwable $exception) {
            fwrite(STDERR, "\nACTUAL ERROR: ".$exception->getMessage()."\n");
            $this->assertStringContainsString('financial history', strtolower($exception->getMessage()));
        }
    }
}
