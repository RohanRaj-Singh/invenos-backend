<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * The normalised form of a contact's phone number, used to recognise the same
 * subscriber however the number was typed.
 *
 * It is indexed but NOT unique. Existing contacts already share a phone number
 * within a company, so a unique index would refuse to migrate and lock the
 * operator out of their own data. Duplicate prevention happens when a record
 * is created, not by forbidding the second row from existing.
 *
 * The column is backfilled here so every existing row is comparable from the
 * moment the migration runs.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('contacts', function (Blueprint $table) {
            $table->string('phone_normalized', 20)->nullable()->after('phone');
            $table->index(['company_id', 'phone_normalized'], 'contacts_company_phone_normalized_index');
        });

        $rows = DB::table('contacts')
            ->whereNotNull('phone')
            ->where('phone', '!=', '')
            ->get(['id', 'phone']);

        foreach ($rows as $row) {
            $normalized = \App\Domains\Contacts\Support\PhoneNormalizer::normalize($row->phone);

            if ($normalized !== null) {
                DB::table('contacts')->where('id', $row->id)->update([
                    'phone_normalized' => $normalized,
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::table('contacts', function (Blueprint $table) {
            $table->dropIndex('contacts_company_phone_normalized_index');
            $table->dropColumn('phone_normalized');
        });
    }
};
