<?php

use App\Domains\Settings\Services\SettingService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('company_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->unique()->constrained()->cascadeOnDelete();
            $table->json('values');
            $table->timestamps();
        });

        if (! Schema::hasTable('companies') || ! Schema::hasTable('settings')) {
            return;
        }

        $defaults = app(SettingService::class)->defaults();
        unset($defaults['backup']);

        $stored = DB::table('settings')->value('values');
        $stored = is_string($stored) ? json_decode($stored, true) : $stored;

        if (is_array($stored)) {
            unset($stored['backup']);
            $defaults = array_replace_recursive($defaults, $stored);
        }

        $now = now();

        foreach (DB::table('companies')->pluck('id') as $companyId) {
            DB::table('company_settings')->insertOrIgnore([
                'company_id' => $companyId,
                'values' => json_encode($defaults),
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('company_settings');
    }
};
