<?php

namespace App\Http\Controllers;

use App\Domains\Branding\Services\BrandingService;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class BrandingController extends Controller
{
    public function __construct(
        private readonly BrandingService $brandingService,
    ) {}

    public function edit(): Response
    {
        return Inertia::render('settings/Business', [
            'branding' => $this->brandingService->get(),
        ]);
    }

    public function update(): RedirectResponse
    {
        $data = request()->validate([
            'business_name' => 'required|string|max:255',
            'address' => 'nullable|string|max:500',
            'phone' => 'nullable|string|max:50',
            'email' => 'nullable|email|max:255',
            'website' => 'nullable|url|max:255',
            'tagline' => 'nullable|string|max:255',
            'tax_number' => 'nullable|string|max:100',
        ]);

        $this->brandingService->update($data);

        return back()->with('success', 'Branding updated successfully.');
    }

    public function uploadLogo(): RedirectResponse
    {
        request()->validate([
            'logo' => 'required|image|mimes:jpeg,png,webp|max:2048',
            // Pixels in the original image, measured by the crop editor. The
            // service re-checks them against the image's real dimensions.
            'crop_x' => 'nullable|integer|min:0',
            'crop_y' => 'nullable|integer|min:0',
            'crop_width' => 'nullable|integer|min:1',
            'crop_height' => 'nullable|integer|min:1',
        ]);

        $crop = request()->filled('crop_width') && request()->filled('crop_height')
            ? [
                'x' => (int) request('crop_x', 0),
                'y' => (int) request('crop_y', 0),
                'width' => (int) request('crop_width'),
                'height' => (int) request('crop_height'),
            ]
            : null;

        $url = $this->brandingService->uploadLogo(request()->file('logo'), null, $crop);

        return back()->with('success', $crop !== null ? 'Logo cropped and saved.' : 'Logo uploaded successfully.');
    }

    public function removeLogo(): RedirectResponse
    {
        $this->brandingService->removeLogo();

        return back()->with('success', 'Logo removed.');
    }
}
