<?php

namespace Tests\Feature\Branding;

use App\Domains\Branding\Services\BrandingService;
use App\Models\Company;
use App\Models\Organization;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/**
 * A business's branding is its own, not the platform's.
 *
 * The logo and business name used to be written to a single global `Setting`
 * row, so every company on the instance shared one identity — a customer of
 * company B received an invoice headed with company A's name.
 */
class CompanyScopedBrandingTest extends TestCase
{
    use RefreshDatabase;

    private BrandingService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = app(BrandingService::class);
    }

    private function company(string $name, string $code): Company
    {
        $organization = Organization::create(['name' => $name.' Org', 'code' => $code.'-ORG', 'status' => 'active']);

        return Company::create([
            'name' => $name,
            'code' => $code,
            'status' => 'active',
            'organization_id' => $organization->id,
        ]);
    }

    private function asCompanyUser(Company $company): User
    {
        $user = User::create([
            'name' => 'Member', 'username' => 'member-'.uniqid(),
            'email' => uniqid().'@test.local', 'password' => 'password',
            'role' => 'admin', 'active' => true,
        ]);
        DB::table('company_user')->insert([
            'user_id' => $user->id, 'company_id' => $company->id,
            'role' => 'admin', 'status' => 'active', 'created_at' => now(), 'updated_at' => now(),
        ]);
        DB::table('organization_user')->insert([
            'user_id' => $user->id, 'organization_id' => $company->organization_id,
            'role' => 'admin', 'status' => 'active', 'joined_at' => now(),
        ]);

        return $user;
    }

    public function test_two_companies_keep_their_own_business_name(): void
    {
        $a = $this->company('Company A', 'CABR');
        $b = $this->company('Company B', 'CBBR');

        $this->service->update(['business_name' => 'Alpha Traders'], $a);
        $this->service->update(['business_name' => 'Beta Stores'], $b);

        $this->assertSame('Alpha Traders', $this->service->get($a)['business_name']);
        $this->assertSame('Beta Stores', $this->service->get($b)['business_name']);
    }

    public function test_one_companies_branding_does_not_leak_into_the_other(): void
    {
        $a = $this->company('Leak A', 'LABR');
        $b = $this->company('Leak B', 'LBBR');

        $this->service->update(['phone' => '03001112233'], $a);

        $this->assertNotSame('03001112233', $this->service->get($b)['phone'] ?? '');
    }

    public function test_an_uploaded_logo_is_recorded_against_the_uploading_company_only(): void
    {
        Storage::fake('public');

        $a = $this->company('Logo A', 'LOGBR-A');
        $b = $this->company('Logo B', 'LOGBR-B');

        $file = UploadedFile::fake()->image('logo.png', 400, 200);

        $this->service->uploadLogo($file, $a);

        $logoA = $this->service->get($a)['business_logo'] ?? '';
        $this->assertNotSame('', $logoA, 'company A has a logo');
        $this->assertSame('', $this->service->get($b)['business_logo'] ?? '', 'company B does not inherit it');
    }

    public function test_replacing_a_logo_deletes_the_previous_file(): void
    {
        Storage::fake('public');
        $company = $this->company('Replace Logo', 'RLBR');

        $this->service->uploadLogo(UploadedFile::fake()->image('first.png', 300, 300), $company);
        $first = $this->service->get($company)['business_logo'];
        $firstPath = substr($first, strlen('/storage/'));

        Storage::disk('public')->assertExists($firstPath);

        $this->service->uploadLogo(UploadedFile::fake()->image('second.png', 300, 300), $company);
        $second = $this->service->get($company)['business_logo'];

        $this->assertNotSame($first, $second);
        Storage::disk('public')->assertMissing($firstPath, 'the replaced file is not left on the disk');
    }

    public function test_removing_a_logo_clears_the_reference_and_the_file(): void
    {
        Storage::fake('public');
        $company = $this->company('Remove Logo', 'RMBR');

        $this->service->uploadLogo(UploadedFile::fake()->image('logo.png', 300, 300), $company);
        $path = substr($this->service->get($company)['business_logo'], strlen('/storage/'));

        $this->service->removeLogo($company);

        $this->assertSame('', $this->service->get($company)['business_logo']);
        Storage::disk('public')->assertMissing($path);
    }
}
