<?php

namespace App\Http\Controllers\Stitching;

use App\Domains\Company\CompanyContext;
use App\Domains\Stitching\Services\GarmentCatalogService;
use App\Domains\Stitching\Services\StitchingMeasurementService;
use App\Http\Controllers\Controller;
use App\Http\Requests\Stitching\StoreStitchingGarmentTypeRequest;
use App\Http\Requests\Stitching\StoreStitchingMeasurementFieldRequest;
use App\Http\Requests\Stitching\UpdateStitchingGarmentTypeRequest;
use App\Http\Requests\Stitching\UpdateStitchingMeasurementFieldRequest;
use App\Models\StitchingGarmentType;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class GarmentTypeController extends Controller
{
    public function __construct(
        private readonly CompanyContext $context,
        private readonly StitchingMeasurementService $measurements,
        private readonly GarmentCatalogService $catalog,
    ) {}

    public function index(): Response
    {
        return Inertia::render('stitching/GarmentTypes/Index', [
            'garmentTypes' => $this->measurements->managementList(),
            'units' => config('stitching.measurement_units', []),
            'catalog' => $this->catalog->templatesForCompany($this->context->requireCompany()),
        ]);
    }

    public function store(StoreStitchingGarmentTypeRequest $request): RedirectResponse
    {
        $this->measurements->createGarmentType($this->context->requireCompany(), $request->validated());

        return back()->with('success', 'Garment type created.');
    }

    public function update(UpdateStitchingGarmentTypeRequest $request, int $garmentType): RedirectResponse
    {
        $type = StitchingGarmentType::query()->findOrFail($garmentType);

        $this->measurements->updateGarmentType($type, $request->validated());

        return back()->with('success', 'Garment type updated.');
    }

    public function storeField(StoreStitchingMeasurementFieldRequest $request, int $garmentType): RedirectResponse
    {
        $type = StitchingGarmentType::query()->findOrFail($garmentType);

        $this->measurements->createField($type, $request->validated());

        return back()->with('success', 'Measurement field added.');
    }

    public function updateField(
        UpdateStitchingMeasurementFieldRequest $request,
        int $garmentType,
        int $field,
    ): RedirectResponse {
        $type = StitchingGarmentType::query()->findOrFail($garmentType);
        $record = $type->measurementFields()->findOrFail($field);

        $this->measurements->updateField($record, $request->validated());

        return back()->with('success', 'Measurement field updated.');
    }

    public function installCatalogTemplate(string $template): RedirectResponse
    {
        $outcome = $this->catalog->install($this->context->requireCompany(), $template);

        return match ($outcome['status']) {
            'installed' => back()->with('success', $outcome['message']),
            'already_installed' => back()->with('info', $outcome['message']),
            default => back()->with('warning', $outcome['message']),
        };
    }

    public function installCatalog(): RedirectResponse
    {
        $result = $this->catalog->installAll($this->context->requireCompany());

        $message = sprintf(
            'Installed %d template%s; %d already present.',
            count($result['installed']),
            count($result['installed']) === 1 ? '' : 's',
            count($result['skipped']),
        );

        if ($result['conflicts'] !== []) {
            $message .= ' '.count($result['conflicts']).' skipped because a garment with the same name already exists.';
        }

        return back()->with($result['conflicts'] === [] ? 'success' : 'warning', $message);
    }
}
