<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('commission_rules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->enum('rate_type', ['percentage', 'fixed']);
            $table->decimal('rate', 12, 4);
            $table->string('basis', 30)->default('sale_total');
            $table->date('starts_on');
            $table->date('ends_on')->nullable();
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['company_id', 'user_id', 'starts_on']);
            $table->index(['company_id', 'is_active']);
        });

        Schema::create('commission_calculations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('period_start');
            $table->date('period_end');
            $table->enum('status', ['draft', 'approved', 'paid', 'void'])->default('draft');
            $table->decimal('total_base', 14, 2)->default(0);
            $table->decimal('total_commission', 14, 2)->default(0);
            $table->timestamp('calculated_at')->nullable();
            $table->timestamp('approved_at')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('paid_at')->nullable();
            $table->foreignId('paid_by')->nullable()->constrained('users')->nullOnDelete();
            $table->decimal('paid_amount', 14, 2)->nullable();
            $table->string('payment_reference', 255)->nullable();
            $table->foreignId('supersedes_id')->nullable()->constrained('commission_calculations')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['company_id', 'user_id', 'period_start']);
            $table->index(['company_id', 'status']);
        });

        Schema::create('commission_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('calculation_id')->constrained('commission_calculations')->cascadeOnDelete();
            $table->foreignId('sale_id')->constrained()->cascadeOnDelete();
            $table->date('sale_date');
            $table->foreignId('rule_id')->nullable()->constrained('commission_rules')->nullOnDelete();
            $table->enum('rate_type', ['percentage', 'fixed']);
            $table->decimal('rate', 12, 4);
            $table->decimal('base_amount', 14, 2);
            $table->decimal('commission_amount', 14, 2);
            $table->enum('entry_type', ['sale', 'adjustment'])->default('sale');
            $table->string('notes', 500)->nullable();
            $table->timestamps();

            $table->unique(['calculation_id', 'sale_id', 'entry_type'], 'commission_entry_unique');
            $table->index('sale_id');
        });

        Schema::create('commission_adjustments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('calculation_id')->constrained('commission_calculations')->cascadeOnDelete();
            $table->foreignId('sale_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('amount', 14, 2);
            $table->string('reason', 255);
            $table->string('source_reference', 255)->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('calculation_id');
            $table->index('sale_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('commission_adjustments');
        Schema::dropIfExists('commission_entries');
        Schema::dropIfExists('commission_calculations');
        Schema::dropIfExists('commission_rules');
    }
};
