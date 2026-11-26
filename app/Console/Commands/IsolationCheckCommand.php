<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class IsolationCheckCommand extends Command
{
    protected $signature = 'invenos:isolation-check {--company= : Limit company-owned checks to one company}';

    protected $description = 'Report operational ownership, relationship, stock, and legacy-data integrity issues';

    public function handle(): int
    {
        $companyId = $this->option('company') !== null ? (int) $this->option('company') : null;
        $rows = [];
        $hardFailures = 0;

        $operationalTables = [
            'contacts',
            'sales',
            'purchase_bills',
            'expenses',
            'returns',
            'financial_transactions',
            'inventory_transactions',
            'consultations',
            'prescriptions',
        ];

        foreach ($operationalTables as $table) {
            $count = DB::table($table)
                ->when($companyId, fn ($query) => $query->where('company_id', $companyId))
                ->whereNull('company_id')
                ->count();
            $rows[] = ["{$table}: null company_id", $count, 'fail'];
            $hardFailures += $count;
        }

        foreach (['products', 'product_categories', 'expense_categories', 'return_reasons'] as $table) {
            $count = DB::table($table)->whereNull('organization_id')->count();
            $rows[] = ["{$table}: null organization_id", $count, 'fail'];
            $hardFailures += $count;
        }

        $crossLinks = [
            'sales customer company' => DB::table('sales')
                ->join('contacts', 'contacts.id', '=', 'sales.customer_id')
                ->when($companyId, fn ($query) => $query->where('sales.company_id', $companyId))
                ->whereColumn('sales.company_id', '!=', 'contacts.company_id')
                ->count(),
            'purchase supplier company' => DB::table('purchase_bills')
                ->join('contacts', 'contacts.id', '=', 'purchase_bills.supplier_id')
                ->when($companyId, fn ($query) => $query->where('purchase_bills.company_id', $companyId))
                ->whereColumn('purchase_bills.company_id', '!=', 'contacts.company_id')
                ->count(),
            'financial contact company' => DB::table('financial_transactions')
                ->join('contacts', 'contacts.id', '=', 'financial_transactions.contact_id')
                ->when($companyId, fn ($query) => $query->where('financial_transactions.company_id', $companyId))
                ->whereColumn('financial_transactions.company_id', '!=', 'contacts.company_id')
                ->count(),
            'return contact company' => DB::table('returns')
                ->join('contacts', 'contacts.id', '=', 'returns.contact_id')
                ->when($companyId, fn ($query) => $query->where('returns.company_id', $companyId))
                ->whereColumn('returns.company_id', '!=', 'contacts.company_id')
                ->count(),
            'consultation patient company' => DB::table('consultations')
                ->join('contacts', 'contacts.id', '=', 'consultations.patient_id')
                ->when($companyId, fn ($query) => $query->where('consultations.company_id', $companyId))
                ->whereColumn('consultations.company_id', '!=', 'contacts.company_id')
                ->count(),
            'prescription patient company' => DB::table('prescriptions')
                ->join('contacts', 'contacts.id', '=', 'prescriptions.patient_id')
                ->when($companyId, fn ($query) => $query->where('prescriptions.company_id', $companyId))
                ->whereColumn('prescriptions.company_id', '!=', 'contacts.company_id')
                ->count(),
        ];

        foreach ($crossLinks as $label => $count) {
            $rows[] = [$label, $count, 'fail'];
            $hardFailures += $count;
        }

        $stockOrgMismatch = DB::table('company_product_stock as cps')
            ->join('products', 'products.id', '=', 'cps.product_id')
            ->join('companies', 'companies.id', '=', 'cps.company_id')
            ->when($companyId, fn ($query) => $query->where('cps.company_id', $companyId))
            ->whereColumn('products.organization_id', '!=', 'companies.organization_id')
            ->count();
        $rows[] = ['company stock product organization mismatch', $stockOrgMismatch, 'fail'];
        $hardFailures += $stockOrgMismatch;

        $duplicateStock = DB::table('company_product_stock')
            ->when($companyId, fn ($query) => $query->where('company_id', $companyId))
            ->selectRaw('company_id, product_id, COUNT(*) as aggregate')
            ->groupBy('company_id', 'product_id')
            ->having('aggregate', '>', 1)
            ->get()
            ->count();
        $rows[] = ['duplicate company stock rows', $duplicateStock, 'fail'];
        $hardFailures += $duplicateStock;

        $duplicateSkus = DB::table('products')
            ->whereNotNull('company_id')
            ->selectRaw('company_id, sku, COUNT(*) as aggregate')
            ->groupBy('company_id', 'sku')
            ->having('aggregate', '>', 1)
            ->get()
            ->count();
        $rows[] = ['duplicate company SKUs', $duplicateSkus, 'fail'];
        $hardFailures += $duplicateSkus;

        $unownedProducts = DB::table('products')
            ->whereNull('deleted_at')
            ->whereNull('company_id')
            ->count();
        $rows[] = ['products without company_id', $unownedProducts, 'warn'];

        $auditGaps = DB::table('audit_logs')->whereNull('organization_id')->count();
        $rows[] = ['audit rows without organization_id', $auditGaps, 'warn'];

        $this->table(['Check', 'Count', 'Severity'], $rows);

        if ($hardFailures > 0) {
            $this->error("Isolation check failed: {$hardFailures} hard issue(s).");

            return self::FAILURE;
        }

        $this->info('Isolation check passed.');

        return self::SUCCESS;
    }
}
