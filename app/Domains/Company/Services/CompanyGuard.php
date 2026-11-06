<?php

namespace App\Domains\Company\Services;

use App\Models\Category;
use App\Models\Contact;
use App\Models\ExpenseCategory;
use App\Models\Product;
use App\Models\PurchaseBill;
use App\Models\PurchaseBillItem;
use App\Models\ReturnReason;
use App\Models\Sale;
use App\Models\SaleItem;

class CompanyGuard
{
    public function requireCompanyId(): int
    {
        return app(CompanyScope::class)->requireId();
    }

    public function contact(int $id, array $roles = []): Contact
    {
        $query = Contact::query();

        foreach ($roles as $role) {
            $query->whereJsonContains('roles', $role);
        }

        return $query->findOrFail($id);
    }

    public function product(int $id): Product
    {
        return Product::withArchived()->findOrFail($id);
    }

    public function category(int $id): Category
    {
        return Category::findOrFail($id);
    }

    public function expenseCategory(int $id): ExpenseCategory
    {
        return ExpenseCategory::findOrFail($id);
    }

    public function returnReason(int $id): ReturnReason
    {
        return ReturnReason::findOrFail($id);
    }

    public function sale(int $id): Sale
    {
        return Sale::findOrFail($id);
    }

    public function purchase(int $id): PurchaseBill
    {
        return PurchaseBill::findOrFail($id);
    }

    public function saleItem(int $id, ?int $saleId = null): SaleItem
    {
        return SaleItem::query()
            ->whereHas('sale', function ($query) use ($saleId) {
                if ($saleId !== null) {
                    $query->whereKey($saleId);
                }
            })
            ->findOrFail($id);
    }

    public function purchaseItem(int $id, ?int $billId = null): PurchaseBillItem
    {
        return PurchaseBillItem::query()
            ->whereHas('purchaseBill', function ($query) use ($billId) {
                if ($billId !== null) {
                    $query->whereKey($billId);
                }
            })
            ->findOrFail($id);
    }
}
