<?php

namespace Database\Seeders;

use App\Domains\Commission\Services\CommissionService;
use App\Domains\Company\CompanyContext;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Sales\DTOs\CreateSaleData;
use App\Domains\Sales\DTOs\SaleItemData;
use App\Models\Company;
use App\Models\CompanyProductStock;
use App\Models\CommissionRule;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Auth;

class CommissionDemoSeeder extends Seeder
{
    public function run(): void
    {
        $company = Company::query()->where('code', 'MAIN')->first() ?? Company::query()->first();
        $salesman = User::query()->where('username', 'saleem')->first()
            ?? User::query()->where('role', 'salesman')->first();

        if ($company === null || $salesman === null) {
            throw new \RuntimeException('Commission demo seed needs a company and a salesman.');
        }

        $isMember = \Illuminate\Support\Facades\DB::table('company_user')
            ->where('company_id', $company->id)
            ->where('user_id', $salesman->id)
            ->where('status', 'active')
            ->exists();

        if (! $isMember) {
            throw new \RuntimeException("{$salesman->username} is not an active member of {$company->name}.");
        }

        $admin = User::query()->where('role', 'admin')->first() ?? $salesman;

        app(CompanyContext::class)->set($company, collect([$company]), CompanyRole::Salesman);
        Auth::login($salesman);

        // One rule is enough to make the current-month preview meaningful.
        $hasRule = CommissionRule::query()
            ->where('company_id', $company->id)
            ->where('user_id', $salesman->id)
            ->where('is_active', true)
            ->exists();

        if (! $hasRule) {
            app(CommissionService::class)->createRule($company, [
                'user_id' => $salesman->id,
                'rate_type' => 'percentage',
                'rate' => 5,
                'starts_on' => now()->startOfMonth()->toDateString(),
                'ends_on' => null,
            ], $admin);

            $this->command?->info("Created a 5% commission rule for {$salesman->name}.");
        }

        $stocks = CompanyProductStock::forCompany($company->id)
            ->where('stock_quantity', '>', 5)
            ->with(['product.category', 'product.sellingUnits'])
            ->orderBy('id')
            ->get()
            ->filter(fn (CompanyProductStock $stock) => $stock->product !== null
                && $stock->product->archived_at === null
                && $stock->product->sellingUnits->isNotEmpty())
            ->values();

        if ($stocks->isEmpty()) {
            throw new \RuntimeException('No stocked products with selling units were found for the demo sales.');
        }

        $service = app(\App\Domains\Sales\Services\SaleService::class);
        $created = 0;

        foreach ([2, 8, 15, 22] as $index => $dayOffset) {
            $date = now()->startOfMonth()->addDays($dayOffset)->format('Y-m-d');
            $invoice = 'DEMO-COMM-' . now()->format('Ym') . '-' . str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT);

            if (Sale::forCompany($company->id)->where('invoice_number', $invoice)->exists()) {
                continue;
            }

            $stock = $stocks[$index % $stocks->count()];
            $product = $stock->product;
            $unit = $product->sellingUnits->firstWhere('is_default', true) ?: $product->sellingUnits->first();
            $quantity = 2;
            $unitPrice = (float) $unit->sale_price;
            $total = round($unitPrice * $quantity, 2);

            $data = new CreateSaleData(
                invoiceNumber: $invoice,
                customerId: 0,
                customerName: 'Walk-in Customer',
                date: $date,
                items: [
                    new SaleItemData(
                        productId: (int) $product->id,
                        productName: $product->name,
                        packagingQuantity: $quantity,
                        baseUnitQuantity: (float) ($unit->quantity ?: 1),
                        baseQuantity: $quantity * (float) ($unit->quantity ?: 1),
                        unitPrice: $unitPrice,
                        total: $total,
                        packagingName: $unit->name,
                        discountPct: 0,
                        category: $product->category?->name ?? '',
                        sellingUnitId: (int) $unit->id,
                    ),
                ],
                discount: 0,
                amountPaid: $total,
                paymentMethod: 'cash',
                paymentStatus: 'paid',
                source: 'pos',
                notes: 'Demo sale for commission testing',
                createdBy: $salesman->username,
                amountTendered: $total,
            );

            $sale = $service->create($data, false, null, (int) $salesman->id, $salesman);
            $created++;
            $this->command?->info("Seeded {$sale->invoice_number} ({$date}) for {$salesman->name}: {$total}.");
        }

        $this->command?->info("Commission demo data ready for {$company->name}: {$created} new sale(s).");
    }
}
