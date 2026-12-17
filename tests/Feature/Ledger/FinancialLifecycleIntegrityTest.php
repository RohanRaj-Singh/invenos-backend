<?php

namespace Tests\Feature\Ledger;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Company;
use App\Models\Contact;
use App\Models\FinancialTransaction;
use App\Models\ReturnModel;
use App\Models\Sale;
use App\Services\Lifecycle\RecordLifecycleService;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Regression coverage for the Phase 1 lifecycle defects:
 * unsafe sale deletion after a return, reversal of compensating rows,
 * lost invoice memos and broken contact restoration.
 */
class FinancialLifecycleIntegrityTest extends CompanyTestCase
{
    public function test_a_sale_with_a_completed_return_cannot_be_deleted(): void
    {
        [$company, $user] = $this->companyWithAdmin();
        $sale = $this->sale($company, 'INV-LC-1', 1000);

        ReturnModel::create([
            'company_id' => $company->id,
            'return_number' => 'SR-LC-1',
            'type' => 'SALE',
            'reference_type' => 'sale',
            'reference_id' => $sale->id,
            'return_date' => now()->toDateString(),
            'status' => 'completed',
            'subtotal' => 100,
            'grand_total' => 100,
        ]);

        $this->expectException(\RuntimeException::class);

        app(RecordLifecycleService::class)->delete($sale, 'test delete', $user);
    }

    public function test_a_sale_with_applied_return_total_cannot_be_deleted(): void
    {
        [$company, $user] = $this->companyWithAdmin();
        $sale = $this->sale($company, 'INV-LC-2', 1000);
        $sale->forceFill(['return_total' => 100, 'return_status' => 'partial'])->save();

        $this->expectException(\RuntimeException::class);

        app(RecordLifecycleService::class)->delete($sale, 'test delete', $user);
    }

    public function test_a_contact_can_be_restored_from_the_recycle_bin(): void
    {
        [$company, $admin] = $this->companyWithAdmin();

        $contact = Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Restore Me',
            'phone' => '0300-9999999',
        ]);

        app(RecordLifecycleService::class)->delete($contact, 'test delete', $admin);

        $this->actingInCompany($admin, $company)
            ->post("/utilities/recycle-bin/contact/{$contact->id}/restore")
            ->assertRedirect();

        $this->assertNull(Contact::find($contact->id)->deleted_at);
    }

    public function test_delete_and_restore_cycles_keep_one_invoice_memo(): void
    {
        [$company, $user] = $this->companyWithAdmin();
        $customer = Contact::create([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => ['customer'],
            'name' => 'Memo Customer',
            'phone' => '0300-8888888',
        ]);
        $sale = $this->sale($company, 'INV-LC-3', 500, $customer);

        FinancialTransaction::create([
            'company_id' => $company->id,
            'contact_id' => $customer->id,
            'direction' => 'in',
            'type' => 'invoice',
            'date' => now()->toDateString(),
            'amount' => 500,
            'method' => 'cash',
            'reference' => 'INV-LC-3',
            'linked_sale_id' => $sale->id,
            'event_key' => 'sale-invoice:'.$sale->id,
            'created_by' => 'test',
        ]);

        $lifecycle = app(RecordLifecycleService::class);

        for ($cycle = 0; $cycle < 2; $cycle++) {
            $lifecycle->delete(Sale::findOrFail($sale->id), 'cycle delete', $user);
            $lifecycle->restore(Sale::withTrashed()->findOrFail($sale->id), $user);
        }

        $memos = FinancialTransaction::where('type', 'invoice')
            ->where('linked_sale_id', $sale->id)
            ->get();

        $this->assertCount(1, $memos);
        $this->assertSame('sale-invoice:'.$sale->id, $memos->first()->event_key);
    }

    public function test_a_compensating_payment_row_cannot_be_reversed(): void
    {
        [$company, $admin] = $this->companyWithAdmin();
        $sale = $this->sale($company, 'INV-LC-4', 1000);

        $original = FinancialTransaction::create([
            'company_id' => $company->id,
            'direction' => 'in',
            'type' => 'collection',
            'date' => now()->toDateString(),
            'amount' => 1000,
            'method' => 'cash',
            'reference' => 'RCPT-INV-LC-4',
            'linked_sale_id' => $sale->id,
            'event_key' => 'test:original:'.$sale->id,
            'created_by' => 'test',
        ]);

        $reversal = FinancialTransaction::create([
            'company_id' => $company->id,
            'direction' => 'out',
            'type' => 'collection',
            'date' => now()->toDateString(),
            'amount' => 1000,
            'method' => 'cash',
            'reference' => 'REV-RCPT-INV-LC-4',
            'linked_sale_id' => $sale->id,
            'event_key' => 'reversal:test:'.$sale->id,
            'reversal_of_id' => $original->id,
            'created_by' => 'test',
        ]);

        $this->actingInCompany($admin, $company)
            ->delete("/payments/{$reversal->id}")
            ->assertStatus(422);

        $this->assertSame(1000.0, (float) $sale->fresh()->amount_paid);
    }

    public function test_a_deleted_sale_cannot_be_deleted_again_nor_restored_twice(): void
    {
        [$company, $user] = $this->companyWithAdmin();
        $sale = $this->sale($company, 'INV-LC-5', 100);
        $lifecycle = app(RecordLifecycleService::class);

        $lifecycle->delete($sale, 'first delete', $user);

        try {
            $lifecycle->delete(Sale::withTrashed()->findOrFail($sale->id), 'second delete', $user);
            $this->fail('A deleted sale must not be deleted twice.');
        } catch (\RuntimeException $e) {
            $this->assertStringContainsString('already deleted', $e->getMessage());
        }

        $lifecycle->restore(Sale::withTrashed()->findOrFail($sale->id), $user);

        $this->expectException(\RuntimeException::class);
        $lifecycle->restore(Sale::findOrFail($sale->id), $user);
    }

    /** @return array{0: Company, 1: \App\Models\User} */
    private function companyWithAdmin(): array
    {
        $company = $this->company($this->organization('LC'), 'LC-A');
        $admin = $this->user();
        $this->member($admin, $company, CompanyRole::Admin);

        return [$company, $admin];
    }

    private function sale(Company $company, string $invoice, float $total, ?Contact $customer = null): Sale
    {
        return Sale::create([
            'company_id' => $company->id,
            'invoice_number' => $invoice,
            'date' => now()->toDateString(),
            'customer_id' => $customer?->id,
            'customer_name' => $customer?->name ?? 'Walk-in Customer',
            'subtotal' => $total,
            'discount' => 0,
            'grand_total' => $total,
            'amount_paid' => $total,
            'outstanding_balance' => 0,
            'payment_status' => 'paid',
            'created_by' => 'test',
        ]);
    }
}
