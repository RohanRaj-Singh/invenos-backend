<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Staff subledger: accruals (salary/production/commission earned), settlements,
 * advances and returns. Cash rows stay in financial_transactions; this table
 * classifies them and records the non-cash earned side.
 *
 * Balance convention: credits increase what the business owes the staff
 * member (payable), debits increase what the staff member owes the business
 * (advance/receivable). Net = SUM(credit) - SUM(debit).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_ledger_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->restrictOnDelete();
            $table->foreignId('staff_profile_id')->constrained()->restrictOnDelete();
            // The cash side, when this entry moved money. Never a second ledger.
            $table->foreignId('financial_transaction_id')->nullable()->constrained('financial_transactions')->nullOnDelete();
            $table->string('entry_type', 40);          // salary, production, commission, advance, reimbursement, other
            $table->string('kind', 20);                // earned, paid, advance, returned, reversal
            $table->string('direction', 10);           // credit (business owes staff), debit (staff owes business)
            $table->decimal('amount', 14, 2);
            $table->date('date');
            $table->string('description')->nullable();
            $table->string('reference_type', 40)->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->string('event_key', 100)->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('reversal_of_id')->nullable()->constrained('staff_ledger_entries')->nullOnDelete();
            $table->timestamp('reversed_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['company_id', 'event_key']);
            $table->index(['company_id', 'staff_profile_id', 'date']);
            $table->index(['company_id', 'entry_type', 'date']);
            $table->index('reference_type');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_ledger_entries');
    }
};
