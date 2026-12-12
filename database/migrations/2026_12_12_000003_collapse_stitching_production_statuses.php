<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Collapse the ten-step stitching workflow into six internal-use statuses.
 *
 * History events keep their original values: they record what happened at the
 * time. Only live orders are remapped so their current status resolves.
 */
return new class extends Migration
{
    private const OLD_TO_NEW = [
        'measurements_confirmed' => 'in_progress',
        'sent_to_tailor' => 'in_progress',
        'received_from_tailor' => 'ready',
        'ready_for_delivery' => 'ready',
        'out_for_delivery' => 'ready',
    ];

    public function up(): void
    {
        if (! Schema::hasTable('stitching_orders')) {
            return;
        }

        foreach (self::OLD_TO_NEW as $old => $new) {
            DB::table('stitching_orders')
                ->where('production_status', $old)
                ->update(['production_status' => $new]);
        }
    }

    public function down(): void
    {
        // Irreversible by design: the old step is not recoverable from the
        // merged status. The remaining statuses stay valid.
    }
};
