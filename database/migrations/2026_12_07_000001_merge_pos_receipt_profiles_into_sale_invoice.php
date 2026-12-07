<?php

use App\Domains\Printing\PosReceiptProfileMerge;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        PosReceiptProfileMerge::run();
    }

    public function down(): void
    {
        // One-way data merge: restore the pre-migration backup to roll back.
    }
};
