<?php

namespace Tests\Feature\Branding;

use App\Domains\Company\Enums\CompanyRole;
use App\Models\Company;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Feature\Company\CompanyTestCase;

/**
 * The logo crop editor's server half.
 *
 * The crop editor measures a rectangle in the original image; the server cuts
 * it with GD and stores both files. What the crop preview shows is exactly what
 * every document draws, and a bad crop costs a re-crop because the original is
 * never discarded.
 */
class LogoCropTest extends CompanyTestCase
{
    private $company;

    private $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $organization = $this->organization('CROP');
        $this->company = $this->company($organization, 'CROPCO');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);

        Storage::fake('public');
    }

    private function acting()
    {
        return $this->actingInCompany($this->admin, $this->company);
    }

    private function currentLogo(): string
    {
        return app(\App\Domains\Branding\Services\BrandingService::class)
            ->get($this->company)['business_logo'] ?? '';
    }

    public function test_uploading_without_a_crop_stores_the_original(): void
    {
        $this->acting()->post('/company/branding/logo', [
            'logo' => UploadedFile::fake()->image('logo.png', 400, 200),
        ])->assertRedirect()->assertSessionHasNoErrors();

        $url = $this->currentLogo();
        $this->assertStringContainsString('logos/', $url);
        Storage::disk('public')->assertExists(substr($url, strlen('/storage/')));
    }

    public function test_a_crop_cuts_the_image_down_and_keeps_the_original(): void
    {
        // A 200×100 image; the editor measures a 100×100 square on the right.
        $this->acting()->post('/company/branding/logo', [
            'logo' => UploadedFile::fake()->image('logo.png', 200, 100),
            'crop_x' => 100, 'crop_y' => 0, 'crop_width' => 100, 'crop_height' => 100,
        ])->assertSessionHasNoErrors();

        $url = $this->currentLogo();
        $path = substr($url, strlen('/storage/'));

        Storage::disk('public')->assertExists($path);
        $this->assertStringStartsWith('logos/', $path);
        $this->assertStringNotContainsString('originals', $path, 'the displayed logo is the cropped one');

        // The original survives under logos/originals.
        $originals = collect(Storage::disk('public')->files('logos/originals'));
        $this->assertNotEmpty($originals, 'the uncropped original is preserved for a re-crop');

        // The stored file really is 100×100 pixels.
        $info = getimagesize(Storage::disk('public')->path($path));
        $this->assertSame([100, 100], [$info[0], $info[1]], 'the crop rectangle decided the stored dimensions');
    }

    public function test_a_crop_outside_the_image_falls_back_to_the_original(): void
    {
        // The editor should never send this; when it does, the business keeps
        // its logo rather than receiving an empty file.
        $this->acting()->post('/company/branding/logo', [
            'logo' => UploadedFile::fake()->image('logo.png', 200, 100),
            'crop_x' => 500, 'crop_y' => 0, 'crop_width' => 100, 'crop_height' => 100,
        ])->assertSessionHasNoErrors();

        $url = $this->currentLogo();
        $this->assertNotSame('', $url, 'the company still has a logo');
        Storage::disk('public')->assertExists(substr($url, strlen('/storage/')));
    }

    public function test_a_zero_width_crop_is_rejected_as_a_validation_error(): void
    {
        $this->acting()->post('/company/branding/logo', [
            'logo' => UploadedFile::fake()->image('logo.png', 200, 100),
            'crop_x' => 0, 'crop_y' => 0, 'crop_width' => 0, 'crop_height' => 100,
        ])->assertSessionHasErrors();
    }

    public function test_replacing_a_logo_removes_the_previous_cropped_file(): void
    {
        $this->acting()->post('/company/branding/logo', [
            'logo' => UploadedFile::fake()->image('first.png', 300, 300),
        ])->assertSessionHasNoErrors();

        $first = $this->currentLogo();

        $this->acting()->post('/company/branding/logo', [
            'logo' => UploadedFile::fake()->image('second.png', 300, 300),
        ])->assertSessionHasNoErrors();

        $second = $this->currentLogo();

        $this->assertNotSame($first, $second);
        Storage::disk('public')->assertMissing(substr($first, strlen('/storage/')));
    }

    public function test_a_logo_from_another_company_is_not_replaced(): void
    {
        $otherOrganization = $this->organization('CROP-OTH');
        $other = $this->company($otherOrganization, 'CROPTH');
        $otherAdmin = $this->user();
        $this->member($otherAdmin, $other, CompanyRole::Admin);

        app(\App\Domains\Branding\Services\BrandingService::class)
            ->uploadLogo(UploadedFile::fake()->image('theirs.png', 300, 300), $other);
        $theirs = $this->currentLogoFor($other);

        $this->acting()->post('/company/branding/logo', [
            'logo' => UploadedFile::fake()->image('mine.png', 300, 300),
        ])->assertSessionHasNoErrors();

        $this->assertSame($theirs, $this->currentLogoFor($other), 'the other company kept its logo');
        $this->assertNotSame($theirs, $this->currentLogo());
    }

    private function currentLogoFor(Company $company): string
    {
        return app(\App\Domains\Branding\Services\BrandingService::class)->get($company)['business_logo'] ?? '';
    }
}
