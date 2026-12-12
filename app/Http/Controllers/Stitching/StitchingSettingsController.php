<?php

namespace App\Http\Controllers\Stitching;

use App\Domains\Company\CompanyContext;
use App\Domains\Stitching\Services\StitchingSettingsService;
use App\Http\Controllers\Controller;
use App\Http\Requests\Stitching\UpdateStitchingSettingsRequest;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class StitchingSettingsController extends Controller
{
    public function __construct(
        private readonly CompanyContext $context,
        private readonly StitchingSettingsService $settings,
    ) {}

    public function edit(): Response
    {
        return Inertia::render('stitching/Settings', [
            'settings' => $this->settings->all($this->context->requireCompany()),
            'units' => config('stitching.measurement_units', []),
            'weekdays' => [
                ['value' => 1, 'label' => 'Monday'],
                ['value' => 2, 'label' => 'Tuesday'],
                ['value' => 3, 'label' => 'Wednesday'],
                ['value' => 4, 'label' => 'Thursday'],
                ['value' => 5, 'label' => 'Friday'],
                ['value' => 6, 'label' => 'Saturday'],
                ['value' => 7, 'label' => 'Sunday'],
            ],
        ]);
    }

    public function update(UpdateStitchingSettingsRequest $request): RedirectResponse
    {
        $this->settings->update($this->context->requireCompany(), $request->validated('settings'));

        return back()->with('success', 'Stitching settings saved. New orders use them; existing orders keep their snapshots.');
    }
}
