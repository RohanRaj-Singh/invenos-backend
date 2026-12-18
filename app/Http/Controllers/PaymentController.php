<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Payments\DTOs\RecordPaymentData;
use App\Domains\Payments\Services\PaymentService;
use App\Domains\Printing\DocumentRenderService;
use App\Models\Contact;
use App\Models\FinancialTransaction;
use App\Domains\Settings\Services\CompanySettingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PaymentController extends Controller
{
    public function __construct(
        private readonly PaymentService $paymentService,
    ) {}

    public function index(): Response
    {
        $search = request('search', '');
        $type = request('type', '');
        $dateFrom = request('date_from', '');
        $dateTo = request('date_to', '');
        $method = request('method', '');
        $collectedById = request('collected_by') ? (int) request('collected_by') : null;
        $payments = $this->paymentService->search($search, $type, $dateFrom, $dateTo, 25, $method, $collectedById);
        $outstanding = $this->paymentService->getOutstandingBalances();

        $contacts = Contact::select('id', 'name', 'phone', 'current_balance')
            ->orderBy('name')
            ->get()
            ->toArray();

        return Inertia::render('payments/PaymentsList', [
            'payments' => $payments->items(),
            'outstanding' => $outstanding,
            'contacts' => $contacts,
            'meta' => [
                'current_page' => $payments->currentPage(),
                'last_page' => $payments->lastPage(),
                'per_page' => $payments->perPage(),
                'total' => $payments->total(),
            ],
            'filters' => [
                'search' => $search,
                'type' => $type,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'method' => $method,
                'collected_by' => $collectedById,
            ],
            'employees' => app(CompanyContext::class)->requireCompany()->users()
                ->wherePivot('status', 'active')
                ->orderBy('name')
                ->get(['users.id', 'users.name'])
                ->map(fn ($user) => ['id' => $user->id, 'name' => $user->name])
                ->values()
                ->all(),
        ]);
    }

    public function storeCustomerPayment(): RedirectResponse
    {
        $data = RecordPaymentData::fromRequest(request()->validate([
            'transaction_type' => 'required|in:sale',
            'transaction_id' => 'required|integer|exists:sales,id',
            'amount' => 'required|numeric|min:1',
            'method' => 'required|string',
            'reference' => 'nullable|string',
            'date' => 'nullable|date',
            'created_by' => 'required|string',
        ]));
        $this->paymentService->recordCustomerPayment($data);
        return back()->with('success', 'Payment recorded successfully.');
    }

    public function storeSupplierPayment(): RedirectResponse
    {
        $data = RecordPaymentData::fromRequest(request()->validate([
            'transaction_type' => 'required|in:purchase',
            'transaction_id' => 'required|integer|exists:purchase_bills,id',
            'amount' => 'required|numeric|min:1',
            'method' => 'required|string',
            'reference' => 'nullable|string',
            'date' => 'nullable|date',
            'created_by' => 'required|string',
        ]));
        $this->paymentService->recordSupplierPayment($data);
        return back()->with('success', 'Payment recorded successfully.');
    }

    public function store(): RedirectResponse
    {
        $data = request()->validate([
            'direction' => 'required|in:in,out',
            'contact_id' => 'required|integer|exists:contacts,id',
            'amount' => 'required|numeric|min:1',
            'method' => 'required|string',
            'reference' => 'required|string',
            'description' => 'nullable|string',
            'date' => 'required|date',
            'created_by' => 'required|string',
        ]);

        $contact = Contact::findOrFail($data['contact_id']);

        \Illuminate\Support\Facades\DB::transaction(function () use ($data, $contact) {
            $type = $data['direction'] === 'in' ? 'collection' : 'payout';

            app(\App\Domains\Ledger\CashLedgerService::class)->record([
                'type' => $type,
                'contact_id' => $contact->id,
                'direction' => $data['direction'],
                'amount' => $data['amount'],
                'method' => $data['method'],
                'reference' => $data['reference'],
                'description' => $data['description'] ?? null,
                'date' => $data['date'],
                'source_type' => 'manual',
                'event_key' => $type . ':' . $contact->id . ':' . $data['reference'],
                'created_by' => $data['created_by'],
            ]);

            // Settlements move the balance toward zero; refunds move it away
            // from zero. PartyBalance owns that rule.
            \App\Domains\Ledger\PartyBalance::applyCash($contact, $type, (float) $data['amount']);
        });

        return back()->with('success', 'Payment recorded successfully.');
    }

    public function printPayment(int $id): Response
    {
        $payment = FinancialTransaction::with('contact', 'collectedBy')->findOrFail($id);
        $company = app(CompanyContext::class)->requireCompany();
        $profiles = app(\App\Domains\Printing\PrintProfileService::class);
        $document = app(DocumentRenderService::class)->resolveForCurrentCompany(
            'payment-receipt',
            request('profile_id') ? (int) request('profile_id') : null,
        );

        return Inertia::render('payments/PaymentPrint', [
            'payment' => $payment->toArray(),
            'document' => $document,
            // With more than one profile the print toolbar offers the choice,
            // mirroring the sale and purchase print pages.
            'profiles' => $profiles->listFor($company, 'payment-receipt'),
        ]);
    }

    public function destroy(int $id): RedirectResponse
    {
        $this->authorize('lifecycle.permanent-delete');

        DB::transaction(function () use ($id) {
            $transaction = FinancialTransaction::with('contact')->lockForUpdate()->findOrFail($id);

            // A staff payout may back a payroll item or a salary expense.
            // Reversing it here would leave those records marked as paid.
            if ($transaction->source_type === 'staff' || $transaction->source_type === 'expense') {
                abort(422, 'This payment must be reversed from its own module (staff ledger, payroll or expenses).');
            }

            abort_unless(
                app(\App\Domains\Ledger\CashLedgerService::class)->isCashType($transaction->type),
                422,
                'Only cash movements can be reversed.'
            );

            // Reversals are compensating rows; the same payment must not be
            // reversed twice or the sale/customer balance is adjusted again.
            if ($transaction->reversed_at !== null) {
                abort(422, 'This payment has already been reversed.');
            }

            // A compensating row (reversal or restoration) is not a payment.
            // Reversing it would adjust the document and party balance again.
            if ($transaction->reversal_of_id !== null || $transaction->restoration_of_id !== null) {
                abort(422, 'Compensating ledger rows cannot be reversed. Reverse the original payment instead.');
            }

            $hasSuccessor = FinancialTransaction::where('reversal_of_id', $transaction->id)
                ->orWhere('restoration_of_id', $transaction->id)
                ->exists();

            if ($hasSuccessor) {
                abort(422, 'This payment already has a reversal or restoration.');
            }

            // Restore the linked document's paid amount.
            //
            // An advance is money held on account, not a payment against this
            // invoice, so reversing it must leave `amount_paid` alone. It is
            // still cash that left the drawer, so the party balance is
            // corrected below.
            $isAdvance = $transaction->type === 'advance';

            if (! $isAdvance && $transaction->linked_sale_id && ($sale = \App\Models\Sale::lockForUpdate()->find($transaction->linked_sale_id))) {
                $applied = (float) $transaction->amount;
                $saleAmountPaid = max(0.0, (float) $sale->amount_paid - $applied);
                $outstanding = max(0.0, (float) $sale->grand_total - $saleAmountPaid);
                $sale->update([
                    'amount_paid' => $saleAmountPaid,
                    'outstanding_balance' => $outstanding,
                    'payment_status' => $outstanding <= 0 ? 'paid' : ($saleAmountPaid > 0 ? 'partial' : 'unpaid'),
                ]);
            }

            if (! $isAdvance && $transaction->linked_purchase_id && ($bill = \App\Models\PurchaseBill::lockForUpdate()->find($transaction->linked_purchase_id))) {
                $billAmountPaid = max(0.0, (float) $bill->amount_paid - (float) $transaction->amount);
                $outstanding = max(0.0, (float) $bill->total_amount - $billAmountPaid);
                $bill->update([
                    'amount_paid' => $billAmountPaid,
                    'outstanding_balance' => $outstanding,
                    'payment_status' => $outstanding <= 0 ? 'paid' : ($billAmountPaid > 0 ? 'partial' : 'unpaid'),
                ]);
            }

            \App\Domains\Ledger\PartyBalance::reverseCash(
                $transaction->contact,
                $transaction->type,
                (float) $transaction->amount,
            );

            app(\App\Domains\Ledger\CashLedgerService::class)->reverse(
                $transaction,
                'Payment reversed',
                auth()->user()?->name,
            );
        });

        return back()->with('success', 'Payment reversed. Contact balance and invoice restored.');
    }
}
