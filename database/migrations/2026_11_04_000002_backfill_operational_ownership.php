<?php

use App\Domains\Company\Services\OperationalOwnershipBackfill;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        app(OperationalOwnershipBackfill::class)->run();
    }

    public function down(): void
    {
        // Ownership data is intentionally not reversed here. The preceding
        // migration's down() drops the ownership columns when rolling back.
    }
};
