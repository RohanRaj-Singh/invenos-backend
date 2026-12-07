<?php

namespace App\Domains\Branding\Services;

use App\Domains\Company\Services\CompanyScope;
use App\Domains\Settings\Services\CompanySettingService;
use App\Domains\Settings\Services\SettingService;
use App\Models\Company;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/**
 * A business's identity: name, contact details and logo.
 *
 * Branding is **company-scoped**. It used to be written to a single global
 * `Setting` row, which meant every company on the instance shared one logo and
 * one business name — a customer of company B received an invoice headed with
 * company A's identity. The company's own settings row is now the authority,
 * and the global row is only a default to fill from.
 */
class BrandingService
{
    public function __construct(
        private readonly CompanySettingService $companySettings,
        private readonly SettingService $globalDefaults,
        private readonly CompanyScope $scope,
    ) {}

    /** Resolve the company whose branding is being read or written. */
    private function company(?Company $company = null): Company
    {
        return $company ?? Company::findOrFail($this->scope->requireId());
    }

    public function get(?Company $company = null): array
    {
        $business = $this->companySettings->get($this->company($company))['business'] ?? [];
        $defaults = $this->globalDefaults->get()['business'] ?? [];

        // Fill anything the company has not set from the platform defaults, so
        // a fresh company still has a usable business name.
        return array_replace($defaults, array_filter($business, fn ($v) => $v !== null && $v !== ''));
    }

    public function update(array $data, ?Company $company = null): array
    {
        $this->companySettings->update($this->company($company), [
            'business' => $data,
        ]);

        return $this->get($company);
    }

    /**
     * Store an uploaded logo and record it against the company.
     *
     * The file lives in `storage/app/public/logos`, which the backup command
     * already includes. The previous logo is deleted so an abandoned upload
     * does not accumulate on the disk.
     *
     * An optional crop rectangle (pixels in the original image, as measured by
     * the crop editor) cuts the logo down before it is stored; the untouched
     * original is kept alongside it in `logos/originals`, so a bad crop costs a
     * re-crop, not a re-upload.
     */
    public function uploadLogo(UploadedFile $file, ?Company $company = null, ?array $crop = null): string
    {
        $company = $this->company($company);
        $previous = $this->get($company)['business_logo'] ?? '';

        // The original is preserved regardless: it is what a later crop works
        // from, and what the user uploaded.
        $originalPath = $file->store('logos/originals', 'public');

        if ($crop !== null) {
            $croppedPath = $this->applyCrop(Storage::disk('public')->path($originalPath), $crop, $file->getMimeType());

            if ($croppedPath !== null) {
                $url = Storage::url($croppedPath);
                $this->companySettings->update($company, ['business' => ['business_logo' => $url]]);
                $this->deletePrevious($previous, $url);

                return $url;
            }

            // An unusable crop falls back to the original rather than failing
            // the upload: the business still has its logo.
        }

        $url = Storage::url($originalPath);
        $this->companySettings->update($company, ['business' => ['business_logo' => $url]]);
        $this->deletePrevious($previous, $url);

        return $url;
    }

    /**
     * Cut a rectangle out of a stored image with GD.
     *
     * Returns the stored path of the cropped file, or null when the image
     * cannot be read or the rectangle falls outside it.
     */
    private function applyCrop(string $originalPath, array $crop, string $mimeType): ?string
    {
        try {
            $source = imagecreatefromstring((string) file_get_contents($originalPath));
        } catch (\Throwable) {
            $source = false;
        }

        if ($source === false) {
            return null;
        }

        $width = imagesx($source);
        $height = imagesy($source);

        $x = max(0, (int) round((float) ($crop['x'] ?? 0)));
        $y = max(0, (int) round((float) ($crop['y'] ?? 0)));
        $cropWidth = (int) round((float) ($crop['width'] ?? 0));
        $cropHeight = (int) round((float) ($crop['height'] ?? 0));

        // A rectangle outside the image is an editor bug, not data to clamp:
        // producing a surprise sliver of logo would be worse than skipping.
        if ($cropWidth < 1 || $cropHeight < 1 || $x + $cropWidth > $width || $y + $cropHeight > $height) {
            imagedestroy($source);

            return null;
        }

        $cropped = imagecreatetruecolor($cropWidth, $cropHeight);

        // PNG logos are usually transparent; GD fills truecolour canvases black.
        if (in_array($mimeType, ['image/png', 'image/webp'], true)) {
            imagealphablending($cropped, false);
            imagesavealpha($cropped, true);
            $transparent = imagecolorallocatealpha($cropped, 0, 0, 0, 127);
            imagefilledrectangle($cropped, 0, 0, $cropWidth, $cropHeight, $transparent);
        }

        imagecopy($cropped, $source, 0, 0, $x, $y, $cropWidth, $cropHeight);

        $relativePath = 'logos/'.uniqid('logo-').'.png';
        $absolutePath = Storage::disk('public')->path($relativePath);
        Storage::disk('public')->makeDirectory(dirname($relativePath));

        $written = imagepng($cropped, $absolutePath);

        imagedestroy($cropped);
        imagedestroy($source);

        return $written ? $relativePath : null;
    }

    private function deletePrevious(string $previous, string $current): void
    {
        if ($previous !== '' && $previous !== $current) {
            $this->deleteStoredLogo($previous);
        }
    }

    /** Remove the company's logo and its stored file. */
    public function removeLogo(?Company $company = null): void
    {
        $company = $this->company($company);
        $previous = $this->get($company)['business_logo'] ?? '';

        $this->companySettings->update($company, [
            'business' => ['business_logo' => ''],
        ]);

        if ($previous !== '') {
            $this->deleteStoredLogo($previous);
        }
    }

    private function deleteStoredLogo(string $url): void
    {
        // The stored value is a public URL ("/storage/logos/x.png"); the path
        // on the disk is everything after that prefix.
        $path = str_starts_with($url, '/storage/')
            ? substr($url, strlen('/storage/'))
            : $url;

        if ($path !== '' && Storage::disk('public')->exists($path)) {
            Storage::disk('public')->delete($path);
        }
    }
}
