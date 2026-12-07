<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * One subscriber, one record — per company, per role.
 *
 * The key is scoped by the contact's primary role as well as the company,
 * because the same person can legitimately be both your customer and your
 * supplier, and a shared household phone is not a duplicate.
 *
 * The key is a stored generated column, so it cannot drift from `roles` and
 * `phone_normalized`: whoever edits those, the key follows.
 *
 * When `phone_normalized` is NULL the key is NULL too. MySQL permits many NULL
 * values in a unique index, so name-only customers remain unlimited.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('contacts', function (Blueprint $table) {
            $table->string('phone_role_key', 64)->nullable()->storedAs(
                "CASE WHEN phone_normalized IS NULL THEN NULL"
                . " ELSE CONCAT(JSON_UNQUOTE(JSON_EXTRACT(roles, '$[0]')), ':', phone_normalized) END"
            );
        });

        Schema::table('contacts', function (Blueprint $table) {
            $table->unique(
                ['company_id', 'phone_role_key'],
                'contacts_company_role_phone_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::table('contacts', function (Blueprint $table) {
            $table->dropUnique('contacts_company_role_phone_unique');
        });

        Schema::table('contacts', function (Blueprint $table) {
            $table->dropColumn('phone_role_key');
        });
    }
};
