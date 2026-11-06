<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Establishes a default organization and company for the existing
 * single-business installation and attaches existing users to both.
 *
 * This migration is intentionally idempotent: running it more than once does
 * not create duplicates. It does not touch operational tables; company
 * scoping of sales, purchases, inventory, and reports is deferred.
 */
return new class extends Migration
{
    private const ORGANIZATION_CODE = 'DEFAULT';

    private const COMPANY_CODE = 'MAIN';

    public function up(): void
    {
        $now = now();
        $businessName = $this->businessName();

        DB::table('organizations')->insertOrIgnore([
            'name' => $businessName,
            'code' => self::ORGANIZATION_CODE,
            'status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $organizationId = DB::table('organizations')
            ->where('code', self::ORGANIZATION_CODE)
            ->value('id');

        if ($organizationId === null) {
            return;
        }

        DB::table('companies')->insertOrIgnore([
            'organization_id' => $organizationId,
            'name' => $businessName,
            'code' => self::COMPANY_CODE,
            'legal_name' => null,
            'status' => 'active',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $companyId = DB::table('companies')
            ->where('organization_id', $organizationId)
            ->where('code', self::COMPANY_CODE)
            ->value('id');

        if ($companyId === null) {
            return;
        }

        $userIds = DB::table('users')
            ->whereNull('deleted_at')
            ->pluck('id');

        foreach ($userIds as $userId) {
            DB::table('organization_user')->insertOrIgnore([
                'organization_id' => $organizationId,
                'user_id' => $userId,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            DB::table('company_user')->insertOrIgnore([
                'company_id' => $companyId,
                'user_id' => $userId,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }
    }

    /**
     * Remove the default foundation only while it is still unused.
     *
     * Rollback cannot distinguish manually-created data that reuses the
     * DEFAULT/MAIN codes from data created here. The guards therefore remove
     * the organization only when no company still references it.
     */
    public function down(): void
    {
        $organizationId = DB::table('organizations')
            ->where('code', self::ORGANIZATION_CODE)
            ->value('id');

        if ($organizationId === null) {
            return;
        }

        $companyId = DB::table('companies')
            ->where('organization_id', $organizationId)
            ->where('code', self::COMPANY_CODE)
            ->value('id');

        if ($companyId !== null) {
            DB::table('company_user')->where('company_id', $companyId)->delete();
        }

        DB::table('organization_user')
            ->where('organization_id', $organizationId)
            ->delete();

        if ($companyId !== null) {
            DB::table('companies')->where('id', $companyId)->delete();
        }

        if (! DB::table('companies')->where('organization_id', $organizationId)->exists()) {
            DB::table('organizations')->where('id', $organizationId)->delete();
        }
    }

    private function businessName(): string
    {
        $raw = DB::table('settings')->value('values');

        if (is_string($raw) && $raw !== '') {
            $settings = json_decode($raw, true);
            $name = $settings['business']['business_name'] ?? null;

            if (is_string($name) && trim($name) !== '') {
                return trim($name);
            }
        }

        return 'Invenos';
    }
};
