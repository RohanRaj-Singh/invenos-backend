<?php

namespace App\Domains\Contracts;

use App\Models\InventoryTransaction;

/**
 * Public inventory write boundary for shared domains and future extensions.
 *
 * Only Inventory may change stock balances or stock-cost state. Callers express
 * an intent; they do not update product stock fields directly.
 */
interface InventoryOperations
{
    public function recordOpeningStock(
        int $productId,
        float $quantity,
        ?float $unitCost = null,
        ?string $user = null,
        ?string $documentDate = null,
    ): InventoryTransaction;

    public function recordPurchase(
        int $productId,
        float $quantity,
        ?string $packagingName = null,
        ?float $packagingQuantity = null,
        ?string $reference = null,
        ?string $notes = null,
        ?string $user = null,
        ?int $referenceId = null,
        ?float $unitCost = null,
        ?string $documentDate = null,
    ): InventoryTransaction;

    public function recordSale(
        int $productId,
        float $quantity,
        ?string $packagingName = null,
        ?float $packagingQuantity = null,
        ?string $reference = null,
        ?string $notes = null,
        ?string $user = null,
        ?int $referenceId = null,
        bool $bypassStockCheck = false,
        ?float $unitCost = null,
        ?string $documentDate = null,
    ): InventoryTransaction;

    public function recordReturn(
        int $productId,
        float $quantity,
        string $returnType = 'sale',
        ?string $packagingName = null,
        ?float $packagingQuantity = null,
        ?string $reference = null,
        ?string $notes = null,
        ?string $user = null,
        ?int $referenceId = null,
        ?float $unitCost = null,
        ?string $documentDate = null,
    ): InventoryTransaction;

    public function recordAdjustment(
        int $productId,
        float $quantity,
        string $type = 'adjustment',
        ?string $reference = null,
        ?string $notes = null,
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?string $packagingName = null,
        ?float $packagingQuantity = null,
        ?string $user = null,
        ?float $unitCost = null,
        ?string $documentDate = null,
    ): InventoryTransaction;
}
