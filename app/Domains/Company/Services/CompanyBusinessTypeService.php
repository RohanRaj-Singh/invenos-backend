<?php

namespace App\Domains\Company\Services;

use App\Models\CommissionCalculation;
use App\Models\Company;
use App\Models\Expense;
use App\Models\FinancialTransaction;
use App\Models\InventoryTransaction;
use App\Models\PurchaseBill;
use App\Models\ReturnModel;
use App\Models\Sale;
use InvalidArgumentException;

/**
 * Controlled business-type changes.
 *
 * A type change is a profile change, not a data migration. Once operational
 * history exists, ordinary edits must not reinterpret the company.
 */
class CompanyBusinessTypeService
{
    public function __construct(
        private readonly BusinessTypeRegistry $registry,
    ) {}

    public function hasOperationalHistory(Company $company): bool
    {
        return Sale::forCompany($company->id)->exists()
            || PurchaseBill::forCompany($company->id)->exists()
            || Expense::forCompany($company->id)->exists()
            || ReturnModel::forCompany($company->id)->exists()
            || InventoryTransaction::forCompany($company->id)->exists()
            || FinancialTransaction::forCompany($company->id)->exists()
            || CommissionCalculation::forCompany($company->id)->exists();
    }

    public function canChangeAny(Company $company): bool
    {
        return ! $this->hasOperationalHistory($company);
    }

    public function canChange(Company $company, string $newType): bool
    {
        if (! $this->registry->exists($newType)) {
            return false;
        }

        if ($newType === ($company->business_type ?: $this->registry->default())) {
            return true;
        }

        return ! $this->hasOperationalHistory($company);
    }

    public function assertCanChange(Company $company, string $newType): void
    {
        if (! $this->registry->exists($newType)) {
            throw new InvalidArgumentException("Unknown business type: {$newType}");
        }

        if (! $this->canChange($company, $newType)) {
            throw new InvalidArgumentException(
                'The business type cannot be changed after operational documents exist.'
            );
        }
    }
}
