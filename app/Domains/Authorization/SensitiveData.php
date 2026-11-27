<?php

namespace App\Domains\Authorization;

use App\Domains\Company\CompanyContext;

/**
 * Field-level visibility for sensitive values that the route permission alone
 * cannot protect (cost, profit, balances). The browser never receives a field
 * it is not allowed to see.
 */
class SensitiveData
{
    public function allows(string $permission): bool
    {
        $company = app(CompanyContext::class)->company();
        $user = request()?->user();

        return $company !== null
            && $user !== null
            && app(AuthorizationService::class)->companyAllows($user, $company, $permission);
    }

    public function canViewProductCost(): bool
    {
        return $this->allows('products.view_cost');
    }

    public function canViewPurchaseCost(): bool
    {
        return $this->allows('purchases.view_cost');
    }

    public function canViewFinancial(): bool
    {
        return $this->allows('reports.view_financial');
    }

    public function canViewBalance(): bool
    {
        return $this->allows('contacts.view_balance');
    }

    public function canViewSales(): bool
    {
        return $this->allows('sales.view');
    }

    public function canViewAllSales(): bool
    {
        return $this->allows('sales.view_all');
    }

    public function canViewPurchases(): bool
    {
        return $this->allows('purchases.view');
    }

    public function stripProduct(array $product): array
    {
        if ($this->canViewProductCost()) {
            return $product;
        }

        foreach ([
            'default_purchase_cost',
            'last_purchase_cost',
            'opening_cost',
            'average_cost',
            'uncosted_qty',
            'stock_value',
        ] as $field) {
            unset($product[$field]);
        }

        return $product;
    }

    public function stripProducts(iterable $products): array
    {
        $rows = [];

        foreach ($products as $product) {
            $rows[] = $this->stripProduct(
                $product instanceof \Illuminate\Database\Eloquent\Model ? $product->toArray() : (array) $product,
            );
        }

        return $rows;
    }

    public function stripSale(array $sale): array
    {
        if (! $this->canViewBalance()) {
            if (isset($sale['customer']) && is_array($sale['customer'])) {
                $sale['customer'] = $this->stripContact($sale['customer']);
            }
        }

        if ($this->canViewProductCost() || empty($sale['items'])) {
            return $sale;
        }

        foreach ($sale['items'] as $index => $item) {
            if (is_array($item)) {
                unset($sale['items'][$index]['cost_price']);
            }
        }

        return $sale;
    }

    public function stripSaleItem(array $item): array
    {
        if (! $this->canViewProductCost()) {
            unset($item['cost_price']);
        }

        if (! $this->canViewBalance() && isset($item['sale']['customer']) && is_array($item['sale']['customer'])) {
            $item['sale']['customer'] = $this->stripContact($item['sale']['customer']);
        }

        return $item;
    }

    public function stripPurchaseItem(array $item): array
    {
        if (! $this->canViewPurchaseCost()) {
            unset($item['unit_cost'], $item['unit_cost_base'], $item['total_cost']);
        }

        if (! $this->canViewBalance() && isset($item['purchase_bill']['supplier']) && is_array($item['purchase_bill']['supplier'])) {
            $item['purchase_bill']['supplier'] = $this->stripContact($item['purchase_bill']['supplier']);
        }

        return $item;
    }

    public function stripPurchase(array $purchase): array
    {
        if (! $this->canViewBalance() && isset($purchase['supplier']) && is_array($purchase['supplier'])) {
            $purchase['supplier'] = $this->stripContact($purchase['supplier']);
        }

        if ($this->canViewPurchaseCost() || empty($purchase['items'])) {
            return $purchase;
        }

        foreach ($purchase['items'] as $index => $item) {
            if (! is_array($item)) {
                continue;
            }

            unset($purchase['items'][$index]['unit_cost'], $purchase['items'][$index]['unit_cost_base'], $purchase['items'][$index]['total_cost']);
        }

        return $purchase;
    }

    public function stripContact(array $contact): array
    {
        if ($this->canViewBalance()) {
            return $contact;
        }

        foreach (['current_balance', 'opening_balance', 'balance_type'] as $field) {
            unset($contact[$field]);
        }

        return $contact;
    }

    public function stripMovement(array $movement): array
    {
        if (! $this->canViewProductCost()) {
            unset($movement['unit_cost']);
        }

        return $movement;
    }
}
