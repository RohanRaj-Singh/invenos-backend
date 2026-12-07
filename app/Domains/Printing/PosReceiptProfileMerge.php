<?php

namespace App\Domains\Printing;

use Illuminate\Support\Facades\DB;

/**
 * Move POS Receipt profiles onto the Sales Invoice document type.
 *
 * A receipt is a thermal profile of a sale, not a separate document. The only
 * data obstacle is the one-default-per-type index: a company can have a Sales
 * Invoice default and a POS Receipt default at the same time, and they cannot
 * both remain defaults after the move. The Sales Invoice default wins because
 * it is the one the invoice surface uses; the receipt default is demoted and
 * receipt printing still picks a thermal profile by paper kind.
 */
final class PosReceiptProfileMerge
{
    public const FROM = 'pos-receipt';
    public const TO = 'sale-invoice';

    public static function run(): void
    {
        DB::transaction(function () {
            $companyIds = DB::table('print_profiles')
                ->where('document_type', self::FROM)
                ->distinct()
                ->pluck('company_id');

            foreach ($companyIds as $companyId) {
                $hasTargetDefault = DB::table('print_profiles')
                    ->where('company_id', $companyId)
                    ->where('document_type', self::TO)
                    ->whereNotNull('defaulted_at')
                    ->exists();

                if ($hasTargetDefault) {
                    DB::table('print_profiles')
                        ->where('company_id', $companyId)
                        ->where('document_type', self::FROM)
                        ->whereNotNull('defaulted_at')
                        ->update(['defaulted_at' => null]);
                }

                DB::table('print_profiles')
                    ->where('company_id', $companyId)
                    ->where('document_type', self::FROM)
                    ->update(['document_type' => self::TO]);
            }
        });
    }
}
