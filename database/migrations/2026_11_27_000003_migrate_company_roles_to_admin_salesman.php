<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Collapse the legacy company roles into the simplified Admin / Salesman model.
 * Manager keeps its old effective capabilities by becoming Admin; Cashier
 * becomes Salesman. `users.role` is untouched (it is the legacy platform flag).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('company_user')) {
            return;
        }

        DB::table('company_user')->where('role', 'manager')->update(['role' => 'admin']);
        DB::table('company_user')->where('role', 'cashier')->update(['role' => 'salesman']);
    }

    public function down(): void
    {
        // Irreversible by design: the original manager/cashier distinction is not
        // recoverable. Both remain valid legacy profile aliases in the enum.
    }
};
