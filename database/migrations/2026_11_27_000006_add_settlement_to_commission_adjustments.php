<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('commission_adjustments', function (Blueprint $table) {
            $table->decimal('settled_amount', 14, 2)->default(0)->after('amount');
            $table->timestamp('recognized_at')->nullable()->after('settled_amount');
            $table->timestamp('settled_at')->nullable()->after('created_by');
            $table->foreignId('settled_by')->nullable()->after('settled_at')->constrained('users')->nullOnDelete();
            $table->foreignId('settled_with_calculation_id')->nullable()->after('settled_by')
                ->constrained('commission_calculations')->nullOnDelete();
            $table->index(['settled_at']);
            $table->index(['recognized_at']);
        });

        Schema::table('commission_calculations', function (Blueprint $table) {
            $table->string('void_reason', 255)->nullable()->after('payment_reference');
        });

        // Existing approved/paid adjustments must be recognized, and any row
        // already marked settled must carry its full amount.
        DB::table('commission_adjustments as a')
            ->join('commission_calculations as c', 'c.id', '=', 'a.calculation_id')
            ->whereIn('c.status', ['approved', 'paid'])
            ->select('a.id', 'a.created_at', 'c.approved_at')
            ->orderBy('a.id')
            ->get()
            ->each(function ($row) {
                if ($row->approved_at === null) {
                    return;
                }

                $recognized = $row->approved_at > $row->created_at
                    ? $row->approved_at
                    : $row->created_at;

                DB::table('commission_adjustments')->where('id', $row->id)->update([
                    'recognized_at' => $recognized,
                ]);
            });

        DB::table('commission_adjustments')
            ->whereNotNull('settled_at')
            ->update(['settled_amount' => DB::raw('amount')]);
    }

    public function down(): void
    {
        Schema::table('commission_calculations', function (Blueprint $table) {
            $table->dropColumn('void_reason');
        });

        Schema::table('commission_adjustments', function (Blueprint $table) {
            $table->dropForeign(['settled_by']);
            $table->dropForeign(['settled_with_calculation_id']);
            $table->dropIndex(['settled_at']);
            $table->dropIndex(['recognized_at']);
            $table->dropColumn([
                'settled_amount', 'recognized_at', 'settled_at',
                'settled_by', 'settled_with_calculation_id',
            ]);
        });
    }
};
