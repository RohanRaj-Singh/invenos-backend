<?php

namespace App\Services\Lifecycle;

use App\Models\Expense;
use App\Models\FinancialTransaction;
use App\Models\PayrollItem;
use App\Models\PayrollRun;
use App\Models\PurchaseBill;
use App\Models\ReturnModel;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\StaffLedgerEntry;
use App\Models\StaffSalaryStructure;
use App\Models\StitchingCommissionCalculation;
use App\Models\StitchingOrder;
use App\Models\StitchingProductionExpense;
use App\Models\StitchingProductionJob;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Field-level audit for sensitive business changes.
 *
 * Only an allowlist of fields per model is recorded, and only when a user is
 * authenticated: this is an accountability trail, not a database change log.
 * Lifecycle (delete/restore) is already audited by RecordLifecycleService.
 */
class AuditObserver
{
    /** @var array<class-string, string[]> */
    private const SENSITIVE = [
        Sale::class => ['grand_total', 'discount', 'amount_paid', 'outstanding_balance', 'payment_status', 'return_total', 'return_status'],
        SaleItem::class => ['unit_price', 'discount_pct', 'discount_amount', 'total', 'cost_price'],
        PurchaseBill::class => ['total_amount', 'discount', 'amount_paid', 'outstanding_balance', 'payment_status', 'return_total', 'return_status'],
        Expense::class => ['amount', 'category_id', 'payment_method', 'date', 'deleted_at'],
        StitchingOrder::class => ['total_amount', 'stitching_charges', 'discount', 'paid_amount', 'outstanding_balance', 'expected_delivery_date', 'production_status'],
        FinancialTransaction::class => ['amount', 'type', 'direction', 'reversed_at', 'reversal_of_id', 'restoration_of_id'],
        StaffLedgerEntry::class => ['amount', 'kind', 'direction', 'reversed_at'],
        PayrollRun::class => ['status', 'total_earned', 'total_paid'],
        PayrollItem::class => ['salary_earned', 'adjustments', 'deductions', 'net_payable', 'paid_amount', 'status'],
        StitchingProductionJob::class => ['master_compensation', 'assignee_staff_id', 'master_staff_id'],
        StitchingCommissionCalculation::class => ['status', 'amount', 'basis', 'rate'],
        StaffSalaryStructure::class => ['monthly_salary', 'effective_from'],
        ReturnModel::class => ['status', 'grand_total', 'refund_amount', 'effects_applied_at'],
        StitchingProductionExpense::class => ['status', 'amount', 'settlement', 'approved_at'],
    ];

    public function updated(Model $model): void
    {
        $user = auth()->user();

        if ($user === null) {
            return;
        }

        $fields = self::SENSITIVE[$model::class] ?? [];
        $changes = [];

        foreach ($model->getChanges() as $field => $new) {
            if (! in_array($field, $fields, true)) {
                continue;
            }

            // Values may be enums/dates; AuditService normalizes and drops
            // unchanged values in one place.
            $changes[$field] = ['old' => $model->getOriginal($field), 'new' => $new];
        }

        if ($changes !== []) {
            app(AuditService::class)->logChange($user, $this->eventName($model).'.updated', $model, $changes);
        }
    }

    public function created(Model $model): void
    {
        $user = auth()->user();

        if ($user === null) {
            return;
        }

        $audit = app(AuditService::class);

        // Every real cash posting is an auditable financial event. Invoice
        // memos are not money and are deliberately skipped.
        if ($model instanceof FinancialTransaction && $model->type !== 'invoice') {
            $audit->logChange($user, 'financial.posted', $model, [
                'type' => ['old' => null, 'new' => $model->type],
                'direction' => ['old' => null, 'new' => $model->direction],
                'amount' => ['old' => null, 'new' => $model->amount],
                'contact_id' => ['old' => null, 'new' => $model->contact_id],
                'source_type' => ['old' => null, 'new' => $model->source_type],
                'source_id' => ['old' => null, 'new' => $model->source_id],
            ]);

            return;
        }

        // The non-cash staff side (earned salary, commission, advances) has no
        // cash row to audit, so the subledger entry is the event.
        if ($model instanceof StaffLedgerEntry) {
            $audit->logChange($user, 'staff_ledger.posted', $model, [
                'entry_type' => ['old' => null, 'new' => $model->entry_type],
                'kind' => ['old' => null, 'new' => $model->kind],
                'direction' => ['old' => null, 'new' => $model->direction],
                'amount' => ['old' => null, 'new' => $model->amount],
            ]);

            return;
        }

        // A discounted or credit sale is a pricing decision worth keeping.
        if ($model instanceof Sale && ((float) $model->discount > 0 || (float) $model->amount_paid < (float) $model->grand_total)) {
            $audit->logChange($user, 'sale.discount_or_credit', $model, [
                'discount' => ['old' => null, 'new' => $model->discount],
                'grand_total' => ['old' => null, 'new' => $model->grand_total],
                'amount_paid' => ['old' => null, 'new' => $model->amount_paid],
                'payment_status' => ['old' => null, 'new' => $model->payment_status],
            ]);
        }
    }

    private function eventName(Model $model): string
    {
        return Str::snake(class_basename($model));
    }
}
