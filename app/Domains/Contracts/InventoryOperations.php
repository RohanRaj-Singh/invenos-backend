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
        ?string $idempotencyKey = null,
        ?string $valuationPolicy = null,
    ): InventoryTransaction;

    /**
     * Receive finished production stock at an explicit unit cost.
     *
     * @return array{
     *   transaction: InventoryTransaction,
     *   previous_stock_quantity: float,
     *   previous_average_cost: ?float,
     *   previous_uncosted_qty: float
     * }
     */
    public function receiveProduction(
        int $productId,
        float $quantity,
        float $unitCost,
        ?string $reference = null,
        ?string $user = null,
        ?string $documentDate = null,
        ?string $idempotencyKey = null,
    ): array;

    public function reverseProduction(
        int $productId,
        float $quantity,
        int $productionInventoryTransactionId,
        ?float $restoreAverageCost,
        float $restoreUncostedQty,
        ?string $reference = null,
        ?string $notes = null,
        ?string $user = null,
        ?string $idempotencyKey = null,
    ): InventoryTransaction;

    /**
     * Deduct dispatched stock from the source company at the transfer cost snapshot.
     */
    public function recordTransferOut(
        int $productId,
        float $quantity,
        int $transferId,
        int $transferItemId,
        float $unitCost,
        ?string $reference = null,
        ?string $notes = null,
        ?string $user = null,
        ?string $idempotencyKey = null,
    ): InventoryTransaction;

    /**
     * Receive good stock into the destination company at the converted unit cost.
     */
    public function recordTransferIn(
        int $productId,
        float $quantity,
        float $unitCost,
        int $transferId,
        int $transferItemId,
        int $receiptId,
        ?string $reference = null,
        ?string $notes = null,
        ?string $user = null,
        ?string $idempotencyKey = null,
    ): InventoryTransaction;

    /**
     * Return cancelled or source-owned stock to the source company at the
     * original dispatch cost.
     */
    public function recordTransferCancel(
        int $productId,
        float $quantity,
        float $unitCost,
        int $transferId,
        int $transferItemId,
        ?string $reference = null,
        ?string $notes = null,
        ?string $user = null,
        ?string $idempotencyKey = null,
    ): InventoryTransaction;
}
