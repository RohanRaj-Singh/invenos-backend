<?php

namespace App\Domains\Stitching\Services;

use App\Domains\Stitching\Enums\ProductionStatus;
use App\Domains\Stitching\Support\Money;
use App\Models\Company;
use App\Models\FinancialTransaction;
use App\Models\StitchingOrder;
use App\Models\StitchingOrderItem;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class StitchingReportService
{
    /** Statuses that count as work underway. */
    private const IN_PROGRESS = [
        ProductionStatus::InProgress->value,
        ProductionStatus::ReadyForFitting->value,
    ];

    /**
     * Operational counters for the stitching dashboard.
     *
     * One grouped query supplies every status counter; the date/assignment
     * counters use the (company_id, status/delivery/tailor) indexes.
     *
     * @return array<string, int|string>
     */
    public function dashboard(Company $company): array
    {
        $today = now()->toDateString();
        $terminal = [ProductionStatus::Delivered->value, ProductionStatus::Cancelled->value];

        $counts = StitchingOrder::forCompany($company->id)
            ->select('production_status', DB::raw('count(*) as aggregate'))
            ->groupBy('production_status')
            ->pluck('aggregate', 'production_status');

        $byStatus = fn (array $statuses): int => (int) collect($statuses)
            ->sum(fn (string $status) => (int) ($counts[$status] ?? 0));

        return [
            'received_today' => StitchingOrder::forCompany($company->id)
                ->whereDate('created_at', $today)
                ->count(),
            'in_progress' => $byStatus(self::IN_PROGRESS),
            'awaiting_tailor' => StitchingOrder::forCompany($company->id)
                ->whereNull('tailor_id')
                ->whereNotIn('production_status', $terminal)
                ->count(),
            'ready_for_fitting' => $byStatus([ProductionStatus::ReadyForFitting->value]),
            'ready_for_delivery' => $byStatus([ProductionStatus::Ready->value]),
            'overdue' => StitchingOrder::forCompany($company->id)
                ->whereDate('expected_delivery_date', '<', $today)
                ->whereNotIn('production_status', $terminal)
                ->count(),
            'completed' => $byStatus([ProductionStatus::Delivered->value]),
            'active' => StitchingOrder::forCompany($company->id)
                ->whereNotIn('production_status', $terminal)
                ->count(),
            'outstanding' => Money::of(
                StitchingOrder::forCompany($company->id)
                    ->where('production_status', '!=', ProductionStatus::Cancelled->value)
                    ->sum('outstanding_balance') ?? 0,
            ),
            'refund_due' => Money::of(
                StitchingOrder::forCompany($company->id)
                    ->where('production_status', ProductionStatus::Cancelled->value)
                    ->sum('paid_amount') ?? 0,
            ),
            'collected_today' => Money::of($this->collectedBetween($company, $today, $today)),
        ];
    }

    /** @return array<int, array<string, mixed>> */
    public function recentOrders(Company $company, int $limit = 8): array
    {
        return StitchingOrder::forCompany($company->id)
            ->latest('id')
            ->limit($limit)
            ->get($this->summaryColumns())
            ->map(fn (StitchingOrder $order) => $this->summary($order))
            ->all();
    }

    /** @return array<int, array<string, mixed>> */
    public function overdueOrders(Company $company, int $limit = 8): array
    {
        return StitchingOrder::forCompany($company->id)
            ->whereDate('expected_delivery_date', '<', now()->toDateString())
            ->whereNotIn('production_status', [
                ProductionStatus::Delivered->value,
                ProductionStatus::Cancelled->value,
            ])
            ->orderBy('expected_delivery_date')
            ->limit($limit)
            ->get($this->summaryColumns())
            ->map(fn (StitchingOrder $order) => $this->summary($order))
            ->all();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function operational(Company $company, array $filters): array
    {
        $query = $this->ordersQuery($company, $filters);

        $byStatus = (clone $query)
            ->select('production_status', DB::raw('count(*) as aggregate'))
            ->groupBy('production_status')
            ->pluck('aggregate', 'production_status');

        $statusRows = array_map(fn (ProductionStatus $status) => [
            'value' => $status->value,
            'label' => $status->label(),
            'count' => (int) ($byStatus[$status->value] ?? 0),
        ], ProductionStatus::cases());

        $byTailor = (clone $query)
            ->select('tailor_id', 'tailor_name', DB::raw('count(*) as aggregate'))
            ->groupBy('tailor_id', 'tailor_name')
            ->orderByDesc('aggregate')
            ->get()
            ->map(fn ($row) => [
                'tailor_id' => $row->tailor_id,
                'tailor_name' => $row->tailor_name ?: 'Unassigned',
                'count' => (int) $row->aggregate,
            ])
            ->all();

        $orderIds = (clone $query)->select('stitching_orders.id');

        $byGarment = StitchingOrderItem::query()
            ->whereIn('stitching_order_id', $orderIds)
            ->leftJoin('stitching_garment_types', 'stitching_garment_types.id', '=', 'stitching_order_items.garment_type_id')
            ->select(
                'stitching_order_items.garment_type_id',
                DB::raw('COALESCE(MAX(stitching_garment_types.name), MAX(stitching_order_items.garment_name)) as garment_name'),
                DB::raw('COUNT(DISTINCT stitching_order_items.stitching_order_id) as orders'),
                DB::raw('SUM(stitching_order_items.quantity) as pieces'),
            )
            ->groupBy('stitching_order_items.garment_type_id')
            ->orderByDesc('orders')
            ->get()
            ->map(fn ($row) => [
                'garment_type_id' => $row->garment_type_id,
                'garment_name' => $row->garment_name ?: 'Unknown garment',
                'orders' => (int) $row->orders,
                'pieces' => (int) $row->pieces,
            ])
            ->all();

        $averageHours = (clone $query)
            ->where('production_status', ProductionStatus::Delivered->value)
            ->whereNotNull('delivered_at')
            ->selectRaw('AVG(TIMESTAMPDIFF(SECOND, created_at, delivered_at)) / 3600 as hours')
            ->value('hours');

        return [
            'received' => (clone $query)->count(),
            'completed' => (clone $query)->where('production_status', ProductionStatus::Delivered->value)->count(),
            'in_progress' => (clone $query)->whereIn('production_status', self::IN_PROGRESS)->count(),
            'overdue' => (clone $query)
                ->whereDate('expected_delivery_date', '<', now()->toDateString())
                ->whereNotIn('production_status', [
                    ProductionStatus::Delivered->value,
                    ProductionStatus::Cancelled->value,
                ])
                ->count(),
            'by_status' => $statusRows,
            'by_tailor' => $byTailor,
            'by_garment' => $byGarment,
            'average_completion_hours' => $averageHours !== null ? round((float) $averageHours, 1) : null,
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function financial(Company $company, array $filters): array
    {
        $query = $this->ordersQuery($company, $filters);

        $active = (clone $query)->where('production_status', '!=', ProductionStatus::Cancelled->value);
        $cancelled = (clone $query)->where('production_status', ProductionStatus::Cancelled->value);

        $orderIds = (clone $query)->select('stitching_orders.id');

        $payments = FinancialTransaction::query()
            ->where('company_id', $company->id)
            ->where('source_type', StitchingPaymentService::SOURCE_TYPE)
            ->whereIn('source_id', $orderIds)
            ->whereIn('type', ['collection', 'refund'])
            ->when($filters['date_from'] ?? null, fn ($q, $from) => $q->whereDate('date', '>=', $from))
            ->when($filters['date_to'] ?? null, fn ($q, $to) => $q->whereDate('date', '<=', $to));

        $settled = (clone $payments)->whereNull('reversed_at')->whereNull('reversal_of_id');

        $collected = (clone $settled)
            ->selectRaw("SUM(CASE WHEN direction = 'in' THEN amount ELSE -amount END) as total")
            ->value('total');

        $byMethod = (clone $settled)
            ->select(
                'method',
                DB::raw("SUM(CASE WHEN direction = 'in' THEN amount ELSE -amount END) as total"),
                DB::raw('COUNT(*) as payments'),
            )
            ->groupBy('method')
            ->orderBy('method')
            ->get()
            ->map(fn ($row) => [
                'method' => $row->method,
                'total' => Money::of($row->total ?? 0),
                'payments' => (int) $row->payments,
            ])
            ->all();

        return [
            'order_value' => Money::of((clone $active)->sum('total_amount') ?? 0),
            'stitching_charges' => Money::of((clone $active)->sum('stitching_charges') ?? 0),
            'discounts' => Money::of((clone $active)->sum('discount') ?? 0),
            'collected' => Money::of($collected ?? 0),
            'outstanding' => Money::of((clone $active)->sum('outstanding_balance') ?? 0),
            'refund_due' => Money::of((clone $cancelled)->sum('paid_amount') ?? 0),
            'cancelled_value' => Money::of((clone $cancelled)->sum('total_amount') ?? 0),
            'cancelled_count' => (clone $cancelled)->count(),
            'reversed' => Money::of((clone $payments)->whereNotNull('reversal_of_id')->sum('amount') ?? 0),
            'reversed_count' => (clone $payments)->whereNotNull('reversal_of_id')->count(),
            'by_method' => $byMethod,
        ];
    }

    /**
     * One row per order for the CSV export.
     *
     * @param  array<string, mixed>  $filters
     * @return array<int, array<string, mixed>>
     */
    public function reportOrders(Company $company, array $filters): array
    {
        return $this->ordersQuery($company, $filters)
            ->orderByDesc('order_date')
            ->orderByDesc('id')
            ->get([
                'order_number', 'order_date', 'customer_name', 'customer_phone',
                'tailor_name', 'production_status', 'payment_status', 'total_amount',
                'paid_amount', 'outstanding_balance', 'expected_delivery_date',
            ])
            ->map(fn (StitchingOrder $order) => [
                'Order' => $order->order_number,
                'Date' => $order->order_date?->toDateString(),
                'Customer' => $order->customer_name,
                'Phone' => $order->customer_phone,
                'Tailor' => $order->tailor_name ?: 'Unassigned',
                'Production' => $order->production_status->label(),
                'Payment' => $order->payment_status->label(),
                'Total' => (string) $order->total_amount,
                'Paid' => (string) $order->paid_amount,
                'Outstanding' => (string) $order->outstanding_balance,
                'Refund Due' => $order->refundDue(),
                'Delivery' => $order->expected_delivery_date?->toDateString(),
                'Cancelled' => $order->isCancelled() ? 'yes' : 'no',
            ])
            ->all();
    }

    /** @return string[] */
    public function csvHeaders(): array
    {
        return [
            'Order', 'Date', 'Customer', 'Phone', 'Tailor', 'Production', 'Payment',
            'Total', 'Paid', 'Outstanding', 'Refund Due', 'Delivery', 'Cancelled',
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return Builder<StitchingOrder>
     */
    private function ordersQuery(Company $company, array $filters): Builder
    {
        return StitchingOrder::forCompany($company->id)
            ->when($filters['date_from'] ?? null, fn ($q, $from) => $q->whereDate('order_date', '>=', $from))
            ->when($filters['date_to'] ?? null, fn ($q, $to) => $q->whereDate('order_date', '<=', $to))
            ->when($filters['tailor_id'] ?? null, fn ($q, $tailor) => $q->where('tailor_id', $tailor))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('production_status', $status))
            ->when($filters['payment_status'] ?? null, fn ($q, $status) => $q->where('payment_status', $status))
            ->when($filters['garment_type_id'] ?? null, fn ($q, $garment) => $q
                ->whereHas('items', fn ($items) => $items->where('garment_type_id', $garment)));
    }

    private function collectedBetween(Company $company, string $from, string $to): float
    {
        $total = FinancialTransaction::query()
            ->where('company_id', $company->id)
            ->where('source_type', StitchingPaymentService::SOURCE_TYPE)
            ->whereIn('type', ['collection', 'refund'])
            ->whereNull('reversed_at')
            ->whereNull('reversal_of_id')
            ->whereBetween('date', [$from, $to])
            ->selectRaw("SUM(CASE WHEN direction = 'in' THEN amount ELSE -amount END) as total")
            ->value('total');

        return (float) ($total ?? 0);
    }

    /** @return string[] */
    private function summaryColumns(): array
    {
        return [
            'id', 'order_number', 'customer_name', 'order_date',
            'expected_delivery_date', 'production_status', 'payment_status',
            'total_amount', 'outstanding_balance',
        ];
    }

    /** @return array<string, mixed> */
    private function summary(StitchingOrder $order): array
    {
        return [
            'id' => $order->id,
            'order_number' => $order->order_number,
            'customer_name' => $order->customer_name,
            'order_date' => $order->order_date?->toDateString(),
            'expected_delivery_date' => $order->expected_delivery_date?->toDateString(),
            'production_status' => $order->production_status->value,
            'production_status_label' => $order->production_status->label(),
            'payment_status' => $order->payment_status->value,
            'total_amount' => (string) $order->total_amount,
            'outstanding_balance' => (string) $order->outstanding_balance,
        ];
    }
}
