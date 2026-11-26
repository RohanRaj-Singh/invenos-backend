<?php

namespace App\Domains\Company\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Derives which company (if any) owns each operational product.
 *
 * `company_products` is only one witness. A product may have sales, purchases,
 * stock, movements, returns or price overrides for a company even when its
 * adoption row is missing. This service gathers all of that evidence, records
 * it per source, and classifies every product. It never guesses: anything it
 * cannot attribute confidently is reported as a conflict for a human to resolve.
 */
class ProductOwnershipEvidence
{
    public const ASSIGN = 'assign';
    public const SPLIT = 'split';
    public const TEMPLATE = 'template';
    public const CONFLICT = 'conflict';

    /**
     * @return array<int, array<string, mixed>> keyed by product id
     */
    public function collect(?int $productId = null): array
    {
        $rows = [];

        $products = DB::table('products')
            ->select('id', 'organization_id', 'name', 'sku', 'company_id')
            ->when($productId !== null, fn ($query) => $query->where('id', $productId))
            ->orderBy('id')
            ->get();

        foreach ($products as $product) {
            $rows[(int) $product->id] = [
                'product_id' => (int) $product->id,
                'organization_id' => $product->organization_id === null ? null : (int) $product->organization_id,
                'name' => $product->name,
                'sku' => $product->sku,
                'current_company_id' => $product->company_id === null ? null : (int) $product->company_id,
                'sources' => [],
                'conflicts' => [],
            ];
        }

        if (Schema::hasTable('company_products')) {
            $this->addSource($rows, 'adoption', DB::table('company_products')
                ->when($productId !== null, fn ($query) => $query->where('product_id', $productId))
                ->select('product_id', 'company_id', DB::raw('COUNT(*) as aggregate'))
                ->groupBy('product_id', 'company_id')
                ->get());
        }

        $this->addSource($rows, 'sales', DB::table('sale_items')
            ->join('sales', 'sales.id', '=', 'sale_items.sale_id')
            ->when($productId !== null, fn ($query) => $query->where('sale_items.product_id', $productId))
            ->select('sale_items.product_id', 'sales.company_id', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('sale_items.product_id', 'sales.company_id')
            ->get());

        $this->addSource($rows, 'purchases', DB::table('purchase_bill_items')
            ->join('purchase_bills', 'purchase_bills.id', '=', 'purchase_bill_items.purchase_bill_id')
            ->when($productId !== null, fn ($query) => $query->where('purchase_bill_items.product_id', $productId))
            ->select('purchase_bill_items.product_id', 'purchase_bills.company_id', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('purchase_bill_items.product_id', 'purchase_bills.company_id')
            ->get());

        $this->addSource($rows, 'movements', DB::table('inventory_transactions')
            ->when($productId !== null, fn ($query) => $query->where('product_id', $productId))
            ->select('product_id', 'company_id', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('product_id', 'company_id')
            ->get());

        $this->addSource($rows, 'stock', DB::table('company_product_stock')
            ->when($productId !== null, fn ($query) => $query->where('product_id', $productId))
            ->select('product_id', 'company_id', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('product_id', 'company_id')
            ->get());

        if (Schema::hasTable('company_selling_unit_prices')) {
            $this->addSource($rows, 'price_overrides', DB::table('company_selling_unit_prices')
                ->join('selling_units', 'selling_units.id', '=', 'company_selling_unit_prices.selling_unit_id')
                ->when($productId !== null, fn ($query) => $query->where('selling_units.product_id', $productId))
                ->select('selling_units.product_id', 'company_selling_unit_prices.company_id', DB::raw('COUNT(*) as aggregate'))
                ->groupBy('selling_units.product_id', 'company_selling_unit_prices.company_id')
                ->get());
        }

        $this->addSource($rows, 'returns', DB::table('return_items')
            ->join('returns', 'returns.id', '=', 'return_items.return_id')
            ->when($productId !== null, fn ($query) => $query->where('return_items.product_id', $productId))
            ->whereNotNull('return_items.product_id')
            ->select('return_items.product_id', 'returns.company_id', DB::raw('COUNT(*) as aggregate'))
            ->groupBy('return_items.product_id', 'returns.company_id')
            ->get());

        $this->addOrphanConflicts($rows, $productId);

        foreach ($rows as $id => $row) {
            $rows[$id] = $this->classify($row);
        }

        return $rows;
    }

    public function hasConflicts(array $rows): bool
    {
        foreach ($rows as $row) {
            if ($row['verdict'] === self::CONFLICT) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param  array<int, array<string, mixed>>  $rows
     */
    private function addSource(array &$rows, string $source, iterable $records): void
    {
        foreach ($records as $record) {
            $productId = (int) $record->product_id;

            if (! isset($rows[$productId])) {
                continue;
            }

            $rows[$productId]['sources'][$source][] = [
                'company_id' => $record->company_id === null ? null : (int) $record->company_id,
                'count' => (int) $record->aggregate,
            ];
        }
    }

    /**
     * A line item whose parent document is gone cannot be attributed. That is a
     * conflict, never a template product.
     *
     * @param  array<int, array<string, mixed>>  $rows
     */
    private function addOrphanConflicts(array &$rows, ?int $productId): void
    {
        $orphans = [
            'sales' => DB::table('sale_items')
                ->leftJoin('sales', 'sales.id', '=', 'sale_items.sale_id')
                ->when($productId !== null, fn ($query) => $query->where('sale_items.product_id', $productId))
                ->whereNull('sales.id')
                ->select('sale_items.product_id', DB::raw('COUNT(*) as aggregate'))
                ->groupBy('sale_items.product_id')
                ->get(),
            'purchases' => DB::table('purchase_bill_items')
                ->leftJoin('purchase_bills', 'purchase_bills.id', '=', 'purchase_bill_items.purchase_bill_id')
                ->when($productId !== null, fn ($query) => $query->where('purchase_bill_items.product_id', $productId))
                ->whereNull('purchase_bills.id')
                ->select('purchase_bill_items.product_id', DB::raw('COUNT(*) as aggregate'))
                ->groupBy('purchase_bill_items.product_id')
                ->get(),
            'returns' => DB::table('return_items')
                ->leftJoin('returns', 'returns.id', '=', 'return_items.return_id')
                ->when($productId !== null, fn ($query) => $query->where('return_items.product_id', $productId))
                ->whereNull('returns.id')
                ->select('return_items.product_id', DB::raw('COUNT(*) as aggregate'))
                ->groupBy('return_items.product_id')
                ->get(),
        ];

        foreach ($orphans as $source => $records) {
            foreach ($records as $record) {
                $id = (int) $record->product_id;

                if (isset($rows[$id])) {
                    $rows[$id]['conflicts'][] = "{$source}: {$record->aggregate} line item(s) with no parent document";
                }
            }
        }
    }

    /**
     * @param  array<string, mixed>  $row
     * @return array<string, mixed>
     */
    private function classify(array $row): array
    {
        $strong = [];
        $weak = [];

        foreach ($row['sources'] as $source => $entries) {
            foreach ($entries as $entry) {
                if ($entry['company_id'] === null) {
                    $row['conflicts'][] = "{$source}: {$entry['count']} record(s) with no company";

                    continue;
                }

                if ($source === 'price_overrides') {
                    $weak[$entry['company_id']] = ($weak[$entry['company_id']] ?? 0) + $entry['count'];

                    continue;
                }

                $strong[$entry['company_id']] = ($strong[$entry['company_id']] ?? 0) + $entry['count'];
            }
        }

        // A price override only makes sense for a company that already has the
        // product in some operational form.
        foreach (array_keys($weak) as $companyId) {
            if (! isset($strong[$companyId])) {
                $row['conflicts'][] = "price override for company {$companyId} with no operational evidence";
            }
        }

        $row['companies'] = $strong;
        $row['weak_companies'] = $weak;

        if ($row['conflicts'] !== []) {
            $row['verdict'] = self::CONFLICT;
        } elseif ($strong === []) {
            $row['verdict'] = self::TEMPLATE;
        } elseif (count($strong) === 1) {
            $row['verdict'] = self::ASSIGN;
        } else {
            $row['verdict'] = self::SPLIT;
        }

        return $row;
    }
}
