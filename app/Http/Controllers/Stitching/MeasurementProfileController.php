<?php

namespace App\Http\Controllers\Stitching;

use App\Domains\Company\CompanyContext;
use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Http\Controllers\Controller;
use App\Http\Controllers\Stitching\Concerns\AuthorizesStitching;
use App\Http\Controllers\Stitching\Concerns\PresentsPagination;
use App\Http\Requests\Stitching\StoreStitchingMeasurementProfileRequest;
use App\Http\Requests\Stitching\UpdateStitchingMeasurementProfileRequest;
use App\Models\Contact;
use App\Models\StitchingMeasurementProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MeasurementProfileController extends Controller
{
    use AuthorizesStitching;
    use PresentsPagination;

    public function __construct(
        private readonly CompanyContext $context,
        private readonly StitchingMeasurementService $measurements,
    ) {}

    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'garment_type_id' => ['nullable', 'integer'],
        ]);

        $search = trim((string) ($filters['search'] ?? ''));
        $garmentTypeId = (int) ($filters['garment_type_id'] ?? 0);

        $profiles = StitchingMeasurementProfile::query()
            ->with(['contact:id,name,phone', 'garmentType:id,name'])
            ->when($search !== '', function ($query) use ($search) {
                $query->whereHas('contact', function ($contact) use ($search) {
                    $contact->where(function ($inner) use ($search) {
                        $inner->where('name', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%");
                    });
                });
            })
            ->when($garmentTypeId > 0, fn ($query) => $query->where('garment_type_id', $garmentTypeId))
            ->latest('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('stitching/Measurements/Index', [
            'profiles' => $profiles->items(),
            'meta' => $this->paginationMeta($profiles),
            'filters' => [
                'search' => $search,
                'garment_type_id' => $garmentTypeId ?: '',
            ],
            'garmentTypes' => $this->measurements->catalog(),
            'units' => config('stitching.measurement_units', []),
            'recentCustomers' => Contact::query()
                ->customers()
                ->orderBy('name')
                ->limit(20)
                ->get(['id', 'name', 'phone'])
                ->toArray(),
            'customerCreateUrl' => route('contacts.create'),
            'lookupUrl' => route('stitching.customers.lookup'),
        ]);
    }

    public function store(StoreStitchingMeasurementProfileRequest $request): RedirectResponse
    {
        $company = $this->context->requireCompany();
        $contact = Contact::query()->findOrFail((int) $request->validated('contact_id'));

        $this->measurements->saveCustomerProfile(
            $company,
            $contact,
            (int) $request->validated('garment_type_id'),
            (string) $request->validated('name'),
            (string) $request->validated('unit'),
            (array) ($request->validated('measurements') ?? []),
            $request->validated('notes'),
            $request->user()->username ?? $request->user()->name,
        );

        return back()->with('success', 'Measurement profile saved.');
    }

    public function update(UpdateStitchingMeasurementProfileRequest $request, int $profile): RedirectResponse
    {
        $record = StitchingMeasurementProfile::query()->findOrFail($profile);

        $this->measurements->updateCustomerProfile(
            $record,
            (string) $request->validated('name'),
            (string) $request->validated('unit'),
            (array) ($request->validated('measurements') ?? []),
            $request->validated('notes'),
        );

        return back()->with('success', 'Measurement profile updated.');
    }

    public function destroy(int $profile): RedirectResponse
    {
        $record = StitchingMeasurementProfile::query()->findOrFail($profile);

        $this->measurements->deleteCustomerProfile($record);

        return back()->with('success', 'Measurement profile deleted.');
    }

    /**
     * A customer's saved profiles, for prefilling an order item.
     */
    public function lookup(Request $request): JsonResponse
    {
        $this->authorizeStitchingAny(
            $request,
            'stitching.view',
            'stitching.create',
            'stitching.edit',
            'stitching.manage_measurements',
        );

        $validated = $request->validate([
            'contact_id' => ['required', 'integer'],
        ]);

        $contact = Contact::query()->findOrFail((int) $validated['contact_id']);

        $profiles = StitchingMeasurementProfile::query()
            ->where('contact_id', $contact->id)
            ->with('garmentType:id,name')
            ->orderBy('name')
            ->get()
            ->map(fn (StitchingMeasurementProfile $profile) => [
                'id' => $profile->id,
                'name' => $profile->name,
                'garment_type_id' => $profile->garment_type_id,
                'garment_type_name' => $profile->garmentType?->name,
                'unit' => $profile->unit,
                'measurements' => $profile->measurements ?? [],
            ])
            ->all();

        return response()->json(['profiles' => $profiles]);
    }
}
