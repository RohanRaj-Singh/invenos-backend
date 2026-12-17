<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Salary configuration and monthly payroll.
 *
 * Salary is an obligation when a run is approved (staff ledger earned entry)
 * and a settlement when it is paid. Deductions default to zero: no policy is
 * invented here.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_salary_structures', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->restrictOnDelete();
            $table->foreignId('staff_profile_id')->constrained()->cascadeOnDelete();
            $table->decimal('monthly_salary', 14, 2);
            $table->date('effective_from');
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['company_id', 'staff_profile_id', 'effective_from'], 'salary_structure_unique');
        });

        Schema::create('payroll_runs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->restrictOnDelete();
            $table->date('period_start');
            $table->date('period_end');
            $table->string('status', 20)->default('draft'); // draft, approved, paid, void
            $table->decimal('total_earned', 14, 2)->default(0);
            $table->decimal('total_paid', 14, 2)->default(0);
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('approved_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['company_id', 'period_start', 'period_end'], 'payroll_run_unique_period');
        });

        Schema::create('payroll_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payroll_run_id')->constrained()->cascadeOnDelete();
            $table->foreignId('staff_profile_id')->constrained()->restrictOnDelete();
            $table->decimal('monthly_salary', 14, 2);
            $table->decimal('salary_earned', 14, 2);
            $table->decimal('adjustments', 14, 2)->default(0);
            $table->decimal('deductions', 14, 2)->default(0);
            $table->decimal('net_payable', 14, 2);
            $table->decimal('paid_amount', 14, 2)->default(0);
            $table->foreignId('staff_earned_entry_id')->nullable()->constrained('staff_ledger_entries')->nullOnDelete();
            $table->foreignId('staff_paid_entry_id')->nullable()->constrained('staff_ledger_entries')->nullOnDelete();
            $table->string('status', 20)->default('draft'); // draft, approved, paid
            $table->timestamps();

            $table->unique(['payroll_run_id', 'staff_profile_id'], 'payroll_item_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payroll_items');
        Schema::dropIfExists('payroll_runs');
        Schema::dropIfExists('staff_salary_structures');
    }
};
