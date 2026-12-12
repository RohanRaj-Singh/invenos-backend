<?php

namespace App\Http\Controllers\Stitching;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use App\Domains\Stitching\DTOs\CreateStitchingOrderData;
use App\Domains\Stitching\DTOs\RecordStitchingPaymentData;
use App\Domains\Stitching\DTOs\UpdateStitchingOrderData;
use App\Domains\Stitching\Enums\PaymentStatus;
use App\Domains\Stitching\Enums\Priority;
use App\Domains\Stitching\Enums\ProductionStatus;
use App\Domains\Stitching\Exceptions\InvalidStitchingTransition;
use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Domains\Stitching\Services\StitchingOrderService;
use App\Domains\Stitching\Services\StitchingPaymentService;
use App\Domains\Stitching\Services\StitchingSettingsService;
use App\Domains\Stitching\Services\StitchingWorkflow;
use App\Http\Controllers\Controller;
use App\Http\Controllers\Stitching\Concerns\AuthorizesStitching;
use App\Http\Controllers\Stitching\Concerns\PresentsPagination;
use App\Http\Requests\Stitching\AssignStitchingTailorRequest;
use App\Http\Requests\Stitching\CancelStitchingOrderRequest;
use App\Http\Requests\Stitching\ChangeStitchingDeliveryDateRequest;
use App\Http\Requests\Stitching\RecordStitchingPaymentRequest;
use App\Http\Requests\Stitching\ReverseStitchingPaymentRequest;
use App\Http\Requests\Stitching\StoreStitchingOrderRequest;
use App\Http\Requests\Stitching\UpdateStitchingOrderRequest;
use App\Http\Requests\Stitching\UpdateStitchingOrderStatusRequest;
use App\Models\Contact;
use App\Models\FinancialTransaction;
use App\Models\StitchingMeasurementProfile;
use App\Models\StitchingOrder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    use AuthorizesStitching;
    use PresentsPagination;

    public function __construct(
        private readonly CompanyContext $context,
        private readonly StitchingOrderService $orders,
        private readonly StitchingPaymentService $payments,
        private readonly StitchingMeasurementService $measurements,
        private readonly StitchingSettingsService $settings,
        private readonly StitchingWorkflow $workflow,
    ) {}

    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', 'string', Rule::in(ProductionStatus::values())],
            'payment_status' => ['nullable', 'string', Rule::in(array_column(PaymentStatus::cases(), 'value'))],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date'],
            'delivery_from' => ['nullable', 'date'],
            'delivery_to' => ['nullable', 'date'],
            'tailor_id' => ['nullable', 'integer'],
            'overdue' => ['nullable', 'boolean'],
            'sort' => ['nullable', 'string', Rule::in(['order_date', 'order_number', 'expected_delivery_date', 'total_amount', 'created_at'])],
            'direction' => ['nullable', 'string', Rule::in(['asc', 'desc'])],
            'per_page' => ['nullable', 'integer', Rule::in([10, 20, 50])],
        ]);

        $search = trim((string) ($filters['search'] ?? ''));
        $status = (string) ($filters['status'] ?? '');
        $paymentStatus = (string) ($filters['payment_status'] ?? '');
        $dateFrom = (string) ($filters['date_from'] ?? '');
        $dateTo = (string) ($filters['date_to'] ?? '');
        $deliveryFrom = (string) ($filters['delivery_from'] ?? '');
        $deliveryTo = (string) ($filters['delivery_to'] ?? '');
        $tailorId = (int) ($filters['tailor_id'] ?? 0);
        $overdue = (bool) ($filters['overdue'] ?? false);
        $sort = (string) ($filters['sort'] ?? 'order_date');
        $direction = (string) ($filters['direction'] ?? 'desc');
        $perPage = (int) ($filters['per_page'] ?? 20);

        $orders = StitchingOrder::query()
            ->withCount('items')
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($inner) use ($search) {
                    $inner->where('order_number', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%")
                        ->orWhere('customer_phone', 'like', "%{$search}%");
                });
            })
            ->when($status !== '', fn ($query) => $query->where('production_status', $status))
            ->when($paymentStatus !== '', fn ($query) => $query->where('payment_status', $paymentStatus))
            ->when($dateFrom !== '', fn ($query) => $query->whereDate('order_date', '>=', $dateFrom))
            ->when($dateTo !== '', fn ($query) => $query->whereDate('order_date', '<=', $dateTo))
            ->when($deliveryFrom !== '', fn ($query) => $query->whereDate('expected_delivery_date', '>=', $deliveryFrom))
            ->when($deliveryTo !== '', fn ($query) => $query->whereDate('expected_delivery_date', '<=', $deliveryTo))
            ->when($tailorId > 0, fn ($query) => $query->where('tailor_id', $tailorId))
            ->when($overdue, fn ($query) => $query
                ->whereDate('expected_delivery_date', '<', now()->toDateString())
                ->whereNotIn('production_status', [
                    ProductionStatus::Delivered->value,
                    ProductionStatus::Cancelled->value,
                ]))
            ->orderBy($sort, $direction)
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();

        return Inertia::render('stitching/Orders/Index', [
            'orders' => $orders->items(),
            'meta' => $this->paginationMeta($orders),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'payment_status' => $paymentStatus,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'delivery_from' => $deliveryFrom,
                'delivery_to' => $deliveryTo,
                'tailor_id' => $tailorId ?: '',
                'overdue' => $overdue,
                'sort' => $sort,
                'direction' => $direction,
                'per_page' => $perPage,
            ],
            'statuses' => ProductionStatus::options(),
            'paymentStatuses' => PaymentStatus::options(),
            'tailors' => $this->companyUsers(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('stitching/Orders/Create', $this->formProps());
    }

    public function store(StoreStitchingOrderRequest $request): RedirectResponse
    {
        $order = $this->orders->create(
            $this->context->requireCompany(),
            $request->user(),
            CreateStitchingOrderData::fromArray($request->validated()),
        );

        return redirect()
            ->route('stitching.orders.show', $order->id)
            ->with('success', "Stitching order {$order->order_number} created.");
    }

    public function show(Request $request, int $order): Response
    {
        $company = $this->context->requireCompany();
        $record = StitchingOrder::query()
            ->with(['items', 'contact:id,name,phone,address', 'tailor:id,name'])
            ->findOrFail($order);

        $profiles = $record->contact_id === null
            ? []
            : StitchingMeasurementProfile::query()
                ->where('contact_id', $record->contact_id)
                ->with('garmentType:id,name')
                ->latest('id')
                ->limit(5)
                ->get()
                ->map(fn (StitchingMeasurementProfile $profile) => [
                    'id' => $profile->id,
                    'name' => $profile->name,
                    'garment_type_name' => $profile->garmentType?->name,
                    'unit' => $profile->unit,
                ])
                ->all();

        $previousOrders = StitchingOrder::query()
            ->when(
                $record->contact_id !== null,
                fn ($query) => $query->where('contact_id', $record->contact_id),
                fn ($query) => $query->where('customer_phone', $record->customer_phone),
            )
            ->whereKeyNot($record->id)
            ->latest('id')
            ->limit(5)
            ->get(['id', 'order_number', 'order_date', 'production_status', 'payment_status', 'total_amount'])
            ->map(fn (StitchingOrder $previous) => [
                'id' => $previous->id,
                'order_number' => $previous->order_number,
                'order_date' => $previous->order_date?->toDateString(),
                'production_status' => $previous->production_status->value,
                'production_status_label' => $previous->production_status->label(),
                'payment_status' => $previous->payment_status->value,
                'total_amount' => (string) $previous->total_amount,
            ])
            ->all();

        $authorization = app(AuthorizationService::class);

        return Inertia::render('stitching/Orders/Show', [
            'order' => $record,
            'events' => $record->events()
                ->with('user:id,name')
                ->orderByDesc('id')
                ->get()
                ->map(fn ($event) => [
                    'id' => $event->id,
                    'type' => $event->type,
                    'from_value' => $event->from_value,
                    'to_value' => $event->to_value,
                    'meta' => $event->meta,
                    'notes' => $event->notes,
                    'created_at' => $event->created_at?->toIso8601String(),
                    'user' => $event->user?->only(['id', 'name']),
                ])
                ->all(),
            'payments' => FinancialTransaction::query()
                ->where('source_type', StitchingPaymentService::SOURCE_TYPE)
                ->where('source_id', $record->id)
                ->with('collectedBy:id,name')
                ->orderBy('date')
                ->orderBy('id')
                ->get()
                ->map(fn (FinancialTransaction $payment) => [
                    'id' => $payment->id,
                    'date' => $payment->date?->toDateString(),
                    'type' => $payment->type,
                    'direction' => $payment->direction,
                    'amount' => (string) $payment->amount,
                    'method' => $payment->method,
                    'reference' => $payment->reference,
                    'description' => $payment->description,
                    'created_by' => $payment->created_by,
                    'collected_by' => $payment->collectedBy?->name,
                    'reversed_at' => $payment->reversed_at?->toIso8601String(),
                    'reversal_of_id' => $payment->reversal_of_id,
                ])
                ->all(),
            'previousOrders' => $previousOrders,
            'profiles' => $profiles,
            'nextStatuses' => array_map(
                fn (ProductionStatus $status) => ['value' => $status->value, 'label' => $status->label()],
                array_values(array_filter(
                    $this->workflow->transitionsFrom($record->production_status),
                    fn (ProductionStatus $status) => $status !== ProductionStatus::Cancelled,
                )),
            ),
            'statuses' => ProductionStatus::options(),
            'paymentMethods' => config('stitching.payment_methods', []),
            'refundDue' => $record->refundDue(),
            'tailors' => $authorization->companyAllows($request->user(), $company, 'stitching.assign_tailor')
                ? $this->companyUsers()
                : [],
        ]);
    }

    public function edit(int $order): Response
    {
        $record = StitchingOrder::query()->with('items')->findOrFail($order);

        abort_if($record->isTerminal(), 403, 'A completed or cancelled order cannot be edited.');

        $props = $this->formProps();

        $props['order'] = [
            'id' => $record->id,
            'order_number' => $record->order_number,
            'customer' => [
                'id' => $record->contact_id,
                'name' => $record->customer_name,
                'phone' => $record->customer_phone,
            ],
            'order_date' => $record->order_date->toDateString(),
            'expected_delivery_date' => $record->expected_delivery_date->toDateString(),
            'priority' => $record->priority->value,
            'additional_charges' => (string) $record->additional_charges,
            'discount' => (string) $record->discount,
            'stitching_charges_override' => $record->stitching_charges_override !== null
                ? (string) $record->stitching_charges_override
                : null,
            'customer_instructions' => $record->customer_instructions,
            'internal_notes' => $record->internal_notes,
            'items' => $record->items->map(fn ($item) => [
                'id' => $item->id,
                'garment_type_id' => $item->garment_type_id,
                'garment_name' => $item->garment_name,
                'quantity' => $item->quantity,
                'unit_price' => (string) $item->unit_price,
                'additional_charges' => (string) $item->additional_charges,
                'discount_amount' => (string) $item->discount_amount,
                'measurement_profile_id' => $item->measurement_profile_id,
                'measurements' => $item->measurements ?? [],
                'fabric_description' => $item->fabric_description,
                'design_notes' => $item->design_notes,
                'item_notes' => $item->item_notes,
            ])->values()->all(),
            'update_url' => route('stitching.orders.update', $record->id),
            'show_url' => route('stitching.orders.show', $record->id),
        ];

        return Inertia::render('stitching/Orders/Edit', $props);
    }

    public function update(UpdateStitchingOrderRequest $request, int $order): RedirectResponse
    {
        $record = StitchingOrder::query()->findOrFail($order);

        $this->orders->update(
            $record,
            UpdateStitchingOrderData::fromArray($request->validated()),
            $request->user(),
        );

        return redirect()
            ->route('stitching.orders.show', $record->id)
            ->with('success', 'Stitching order updated.');
    }

    public function updateStatus(UpdateStitchingOrderStatusRequest $request, int $order): RedirectResponse
    {
        $record = StitchingOrder::query()->findOrFail($order);
        $to = ProductionStatus::from((string) $request->validated('status'));
        $override = $request->boolean('override');

        if ($override) {
            abort_unless(
                app(AuthorizationService::class)->currentCompanyAllows($request->user(), 'stitching.override_status'),
                403,
                'You cannot override the stitching workflow.',
            );
        }

        try {
            $this->orders->updateStatus(
                $record,
                $to,
                $request->user(),
                $request->validated('notes'),
                $override,
            );
        } catch (InvalidStitchingTransition $exception) {
            throw ValidationException::withMessages(['status' => $exception->getMessage()]);
        }

        return back()->with('success', 'Order status updated.');
    }

    public function assignTailor(AssignStitchingTailorRequest $request, int $order): RedirectResponse
    {
        $record = StitchingOrder::query()->findOrFail($order);

        $this->orders->assignTailor(
            $record,
            $request->validated('tailor_id') !== null ? (int) $request->validated('tailor_id') : null,
            $request->user(),
            $request->validated('notes'),
        );

        return back()->with('success', 'Tailor assignment updated.');
    }

    public function changeDeliveryDate(ChangeStitchingDeliveryDateRequest $request, int $order): RedirectResponse
    {
        $record = StitchingOrder::query()->findOrFail($order);

        $this->orders->changeDeliveryDate(
            $record,
            (string) $request->validated('expected_delivery_date'),
            $request->user(),
            (string) $request->validated('reason'),
        );

        return back()->with('success', 'Delivery date updated.');
    }

    public function recordPayment(RecordStitchingPaymentRequest $request, int $order): RedirectResponse
    {
        $record = StitchingOrder::query()->findOrFail($order);

        $result = $this->payments->record(
            $record,
            RecordStitchingPaymentData::fromArray($request->validated()),
            $request->user(),
        );

        return back()->with(
            'success',
            $result['duplicate'] ? 'This payment was already recorded.' : 'Payment recorded.',
        );
    }

    public function reversePayment(
        ReverseStitchingPaymentRequest $request,
        int $order,
        int $transaction,
    ): RedirectResponse {
        $company = $this->context->requireCompany();
        $record = StitchingOrder::query()->findOrFail($order);

        // The payment must belong to this order: a crafted id can never
        // reverse another order's (or company's) collection.
        FinancialTransaction::forCompany($company->id)
            ->where('source_type', StitchingPaymentService::SOURCE_TYPE)
            ->where('source_id', $record->id)
            ->findOrFail($transaction);

        $this->payments->reverse($transaction, $request->user(), $request->validated('reason'));

        return back()->with('success', 'Payment reversed.');
    }

    public function cancel(CancelStitchingOrderRequest $request, int $order): RedirectResponse
    {
        $record = StitchingOrder::query()->findOrFail($order);

        $this->orders->cancel($record, (string) $request->validated('reason'), $request->user());

        return back()->with('success', 'Order cancelled. Recorded payments remain as a customer credit until refunded.');
    }

    public function customerLookup(Request $request): JsonResponse
    {
        $this->authorizeStitchingAny(
            $request,
            'stitching.view',
            'stitching.create',
            'stitching.edit',
            'stitching.manage_measurements',
        );

        $search = trim((string) $request->query('q', ''));

        $customers = Contact::query()
            ->customers()
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($inner) use ($search) {
                    $inner->where('name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->orderBy('name')
            ->limit(20)
            ->get(['id', 'name', 'phone']);

        return response()->json(['customers' => $customers]);
    }

    /** @return array<int, array{id: int, name: string}> */
    private function companyUsers(): array
    {
        return $this->context->requireCompany()->users()
            ->wherePivot('status', 'active')
            ->orderBy('name')
            ->get(['users.id', 'users.name'])
            ->map(fn ($user) => ['id' => $user->id, 'name' => $user->name])
            ->values()
            ->all();
    }

    /** @return array<string, mixed> */
    private function formProps(): array
    {
        $company = $this->context->requireCompany();

        return [
            'garmentTypes' => $this->measurements->catalog(),
            'defaults' => [
                'unit' => $this->settings->defaultUnit($company),
                'stitching_charge' => $this->settings->defaultStitchingCharge($company),
            ],
            'paymentMethods' => config('stitching.payment_methods', []),
            'priorities' => array_map(
                fn (Priority $priority) => ['value' => $priority->value, 'label' => $priority->label()],
                Priority::cases(),
            ),
            'recentCustomers' => Contact::query()
                ->customers()
                ->orderBy('name')
                ->limit(20)
                ->get(['id', 'name', 'phone'])
                ->toArray(),
            'lookupUrl' => route('stitching.customers.lookup'),
            'profilesLookupUrl' => route('stitching.measurement-profiles.lookup'),
            'customerCreateUrl' => route('contacts.create'),
        ];
    }
}
