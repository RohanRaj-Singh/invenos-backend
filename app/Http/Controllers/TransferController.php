<?php

namespace App\Http\Controllers;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use App\Domains\Inventory\Services\CostResolver;
use App\Domains\Products\Services\ProductQuantityService;
use App\Domains\Products\Services\ProductService;
use App\Domains\Products\Services\ProductUnitService;
use App\Domains\Warehouse\Services\TransferService;
use App\Models\Company;
use App\Models\Product;
use App\Models\WarehouseTransfer;
use App\Models\WarehouseTransferItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TransferController extends Controller
{
    public function __construct(
        private readonly TransferService $transfers,
        private readonly AuthorizationService $authorization,
        private readonly ProductQuantityService $quantities,
        private readonly ProductUnitService $units,
        private readonly CostResolver $costs,
        private readonly ProductService $products,
    ) {}

    public function index(Request $request): Response
    {
        $company = app(CompanyContext::class)->requireCompany();

        $transfers = WarehouseTransfer::forCompany($company->id)
            ->when($company->business_type !== 'warehouse', fn ($query) => $query
                ->where('destination_company_id', $company->id))
            ->with(['sourceCompany:id,name,code', 'destinationCompany:id,name,code', 'items'])
            ->when($request->string('status')->toString() !== '', fn ($query) => $query->where('status', $request->string('status')->toString()))
            ->orderByDesc('created_at')
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('warehouse/Transfers/Index', [
            'company' => $company->only(['id', 'name', 'code', 'business_type']),
            'transfers' => $transfers->through(fn (WarehouseTransfer $transfer) => $this->row($transfer)),
            'filters' => ['status' => $request->string('status')->toString()],
            'summary' => $this->transfers->summary($company),
        ]);
    }

    public function create(): Response
    {
        $company = app(CompanyContext::class)->requireCompany();
        abort_unless($company->business_type === 'warehouse', 403, 'Only a Warehouse company can send stock.');

        $destinations = Company::query()
            ->where('organization_id', $company->organization_id)
            ->where('status', 'active')
            ->where('business_type', 'retail')
            ->where('id', '!=', $company->id)
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'business_type']);

        $products = $this->products->search(perPage: 500, activeCompanyOnly: true)->items();

        return Inertia::render('warehouse/Transfers/Create', [
            'company' => $company->only(['id', 'name', 'code']),
            'destinations' => $destinations->map->only(['id', 'name', 'code'])->values(),
            'products' => collect($products)->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'sku' => $product->sku,
                'stock_quantity' => (float) $product->stock_quantity,
                'base_unit_id' => $product->base_unit_id,
                'base_unit_name' => $this->units->resolveDisplayUnit($product->base_unit_id),
                'average_cost' => $this->costs->unitCost($product),
                'units' => $this->quantities->options($product),
            ])->values(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $company = app(CompanyContext::class)->requireCompany();
        abort_unless($company->business_type === 'warehouse', 403, 'Only a Warehouse company can send stock.');

        $data = $request->validate([
            'destination_company_id' => [
                'required', 'integer',
                Rule::exists('companies', 'id')
                    ->where('organization_id', $company->organization_id)
                    ->where('status', 'active')
                    ->where('business_type', 'retail'),
            ],
            'items' => ['required', 'array', 'min:1'],
            'items.*.source_product_id' => [
                'required', 'integer',
                Rule::exists('products', 'id')->where('company_id', $company->id)->whereNull('archived_at'),
            ],
            'items.*.quantity' => ['required', 'numeric', 'gt:0'],
            'items.*.unit_key' => ['nullable', 'string', 'max:100'],
            'items.*.transfer_unit_cost' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'idempotency_key' => ['nullable', 'string', 'max:100'],
        ]);

        $destination = Company::query()->findOrFail($data['destination_company_id']);
        $transfer = $this->transfers->send($request->user(), $company, $destination, $data);

        return redirect()->route('transfers.show', $transfer)
            ->with('success', "Stock sent to {$destination->name}.");
    }

    public function show(Request $request, WarehouseTransfer $transfer): Response
    {
        $company = app(CompanyContext::class)->requireCompany();
        $transfer = $this->findForCompany($transfer->id, $company);
        $transfer->load([
            'createdBy:id,name',
            'dispatchedBy:id,name',
            'confirmedBy:id,name',
            'items.destinationProduct',
        ]);

        $activeId = (int) $company->id;

        return Inertia::render('warehouse/Transfers/Show', [
            'transfer' => $this->detail($transfer),
            'can' => [
                'confirm' => $activeId === (int) $transfer->destination_company_id
                    && $transfer->status === WarehouseTransfer::STATUS_SENT
                    && $this->authorization->companyAllows($request->user(), $transfer->destinationCompany, 'warehouse.transfers.receive'),
                'cancel' => $activeId === (int) $transfer->source_company_id
                    && $transfer->status === WarehouseTransfer::STATUS_SENT
                    && $this->authorization->companyAllows($request->user(), $transfer->sourceCompany, 'warehouse.transfers.cancel'),
            ],
        ]);
    }

    public function confirm(Request $request, WarehouseTransfer $transfer): RedirectResponse
    {
        $company = app(CompanyContext::class)->requireCompany();
        $transfer = $this->findForCompany($transfer->id, $company);
        $this->transfers->confirm($request->user(), $transfer);

        return back()->with('success', 'Stock confirmed.');
    }

    public function cancel(Request $request, WarehouseTransfer $transfer): RedirectResponse
    {
        $company = app(CompanyContext::class)->requireCompany();
        $transfer = $this->findForCompany($transfer->id, $company);
        $data = $request->validate(['reason' => ['required', 'string', 'max:500']]);
        $this->transfers->cancel($request->user(), $transfer, $data['reason']);

        return back()->with('success', 'Transfer reversed.');
    }

    private function findForCompany(int $id, Company $company): WarehouseTransfer
    {
        $transfer = WarehouseTransfer::forCompany($company->id)->findOrFail($id);

        $transfer->setRelation('sourceCompany', Company::query()->findOrFail($transfer->source_company_id));
        $transfer->setRelation('destinationCompany', Company::query()->findOrFail($transfer->destination_company_id));

        abort_unless(
            $this->authorization->companyAllows(request()->user(), $company, 'warehouse.transfers.view'),
            403,
            'You do not have transfer access.',
        );

        return $transfer;
    }

    private function row(WarehouseTransfer $transfer): array
    {
        $items = $transfer->items;

        return [
            'id' => $transfer->id,
            'transfer_number' => $transfer->transfer_number,
            'status' => $transfer->status,
            'source' => $transfer->sourceCompany?->only(['id', 'name', 'code']),
            'destination' => $transfer->destinationCompany?->only(['id', 'name', 'code']),
            'items_count' => $items->count(),
            'product_count' => $items->pluck('source_product_id')->unique()->count(),
            'quantity_sent' => round((float) $items->sum('quantity_dispatched'), 4),
            'stock_unit_summary' => $items
                ->groupBy(fn (WarehouseTransferItem $item) => $item->stock_unit_name ?: $item->source_unit_name)
                ->map(fn ($group, $unit) => trim(number_format((float) $group->sum('quantity_dispatched'), 2, '.', '').' '.$unit))
                ->values()
                ->all(),
            'total_transfer_value' => $transfer->total_transfer_value,
            'dispatched_at' => $transfer->dispatched_at,
            'confirmed_at' => $transfer->confirmed_at,
            'created_at' => $transfer->created_at,
        ];
    }

    private function detail(WarehouseTransfer $transfer): array
    {
        return [
            'id' => $transfer->id,
            'transfer_number' => $transfer->transfer_number,
            'status' => $transfer->status,
            'notes' => $transfer->notes,
            'total_transfer_value' => $transfer->total_transfer_value,
            'source' => $transfer->sourceCompany?->only(['id', 'name', 'code']),
            'destination' => $transfer->destinationCompany?->only(['id', 'name', 'code']),
            'created_by' => $transfer->createdBy?->name,
            'created_at' => $transfer->created_at,
            'sent_at' => $transfer->dispatched_at,
            'confirmed_by' => $transfer->confirmedBy?->name,
            'confirmed_at' => $transfer->confirmed_at,
            'items' => $transfer->items->map(fn (WarehouseTransferItem $item) => [
                'id' => $item->id,
                'line_number' => $item->line_number,
                'product_name' => $item->product_name,
                'source_sku' => $item->source_sku,
                'source_unit_id' => $item->source_unit_id,
                'source_unit_name' => $item->source_unit_name,
                'entered_quantity' => $item->entered_quantity,
                'entered_unit_name' => $item->entered_unit_name,
                'conversion_factor' => $item->conversion_factor,
                'stock_unit_id' => $item->stock_unit_id,
                'stock_unit_name' => $item->stock_unit_name ?: $item->source_unit_name,
                'quantity' => $item->quantity_dispatched,
                'display_quantity' => $item->displayEnteredQuantity(),
                'transfer_unit_cost' => $item->transfer_unit_cost,
                'destination_unit_name' => $item->destination_unit_name,
                'destination_unit_factor' => $item->destination_unit_factor,
                'destination_quantity' => $item->destinationQuantity(),
                'destination_product' => $item->destinationProduct?->only(['id', 'name', 'sku']),
            ])->values(),
            'cancellation' => $transfer->cancellations()->with('items')->first()?->only(['reason', 'cancelled_at']),
        ];
    }
}
