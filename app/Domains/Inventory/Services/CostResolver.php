<?php

namespace App\Domains\Inventory\Services;

use App\Domains\Company\Services\CompanyScope;
use App\Models\Product;
use App\Models\PurchaseBillItem;

/**
 * Resolves the best available cost per inventory (base) unit.
 *
 * Legacy `last_purchase_cost` / `default_purchase_cost` are stored per
 * purchase pack, so they are only used after dividing by the pack factor.
 * When nothing is reliable the answer is null — never an invented number.
 */
class CostResolver
{
    public function unitCost(Product $product): ?float
    {
        $stock = app(CompanyStockService::class)->find((int) $product->id);
        $averageCost = $stock ? $stock->average_cost : $product->average_cost;
        $lastPurchaseCost = $stock ? $stock->last_purchase_cost : $product->last_purchase_cost;

        if ($averageCost !== null) {
            return (float) $averageCost;
        }

        if ($product->opening_cost !== null) {
            return (float) $product->opening_cost;
        }

        $line = $this->latestPurchaseLine($product);
        if ($line) {
            if ($line->unit_cost_base !== null) {
                return (float) $line->unit_cost_base;
            }

            $packQty = (float) $line->purchase_pack_qty;
            if ($packQty > 0) {
                return (float) $line->unit_cost / $packQty;
            }
        }

        $packQty = $this->defaultPackQty($product);

        if ($lastPurchaseCost !== null) {
            return $packQty > 1
                ? (float) $lastPurchaseCost / $packQty
                : (float) $lastPurchaseCost;
        }

        if ($product->default_purchase_cost !== null) {
            return $packQty > 1
                ? (float) $product->default_purchase_cost / $packQty
                : (float) $product->default_purchase_cost;
        }

        return null;
    }

    public function costBasis(Product $product): string
    {
        $stock = app(CompanyStockService::class)->find((int) $product->id);
        $averageCost = $stock ? $stock->average_cost : $product->average_cost;
        $lastPurchaseCost = $stock ? $stock->last_purchase_cost : $product->last_purchase_cost;

        if ($averageCost !== null) return 'exact';
        if ($product->opening_cost !== null) return 'exact';
        if ($this->latestPurchaseLine($product)) return 'estimated';
        if ($lastPurchaseCost !== null || $product->default_purchase_cost !== null) return 'estimated';
        return 'unavailable';
    }

    private function latestPurchaseLine(Product $product): ?PurchaseBillItem
    {
        $companyId = app(CompanyScope::class)->id();

        return PurchaseBillItem::query()
            ->join('purchase_bills', 'purchase_bills.id', '=', 'purchase_bill_items.purchase_bill_id')
            ->where('purchase_bill_items.product_id', $product->id)
            ->when($companyId, fn ($query) => $query->where('purchase_bills.company_id', $companyId))
            ->whereNull('purchase_bills.deleted_at')
            ->orderByDesc('purchase_bills.date')
            ->orderByDesc('purchase_bill_items.id')
            ->select('purchase_bill_items.*')
            ->first();
    }

    private function defaultPackQty(Product $product): float
    {
        $unit = $product->sellingUnits()->where('is_default', true)->first()
            ?? $product->sellingUnits()->first();

        return (float) ($unit?->quantity ?? 1);
    }
}
