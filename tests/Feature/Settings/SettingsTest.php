<?php

namespace Tests\Feature\Settings;

use App\Domains\Settings\DTOs\UpdateSettingsData;
use App\Domains\Settings\Services\SettingService;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SettingsTest extends TestCase
{
    use RefreshDatabase;

    private SettingService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = app(SettingService::class);
    }

    private function admin(): User
    {
        $suffix = uniqid();

        $user = User::create([
            'name' => 'Settings Admin',
            'username' => "settings-{$suffix}",
            'email' => "settings-{$suffix}@example.com",
            'password' => 'password',
            'role' => 'admin',
            'active' => true,
        ]);

        $this->attachToDefaultCompany($user);

        return $user;
    }

    public function test_defaults_returned_when_no_db_row(): void
    {
        $settings = $this->service->get();
        $this->assertEquals('Invenos', $settings['business']['business_name']);
        $this->assertEquals('PKR', $settings['business']['currency']);
    }

    public function test_can_update_business_settings(): void
    {
        $data = UpdateSettingsData::fromRequest([
            'business' => ['business_name' => 'Test Clinic', 'currency' => 'USD'],
        ]);

        $result = $this->service->update($data);

        $this->assertEquals('Test Clinic', $result['business']['business_name']);
        $this->assertEquals('USD', $result['business']['currency']);
        $this->assertDatabaseCount('settings', 1);
    }

    public function test_partial_update_merges_with_existing(): void
    {
        Setting::create(['values' => $this->service->defaults()]);

        $this->service->update(UpdateSettingsData::fromRequest([
            'business' => ['business_name' => 'Clinic One'],
        ]));

        $result = $this->service->update(UpdateSettingsData::fromRequest([
            'business' => ['phone' => '+92 300 1111111'],
        ]));

        $this->assertEquals('Clinic One', $result['business']['business_name']);
        $this->assertEquals('+92 300 1111111', $result['business']['phone']);
    }

    public function test_can_update_pos_settings(): void
    {
        $result = $this->service->update(UpdateSettingsData::fromRequest([
            'pos' => ['default_payment_method' => 'easypaisa'],
        ]));

        $this->assertEquals('easypaisa', $result['pos']['default_payment_method']);
    }

    public function test_can_reset_to_defaults(): void
    {
        $this->service->update(UpdateSettingsData::fromRequest([
            'business' => ['business_name' => 'Custom Name'],
        ]));

        $reset = $this->service->reset();
        $this->assertEquals('Invenos', $reset['business']['business_name']);
    }

    public function test_http_update_endpoint_works(): void
    {
        $response = $this->actingAs($this->admin())->put('/settings', [
            'business' => ['business_name' => 'HTTP Update Test'],
        ]);

        $response->assertSessionHas('success');
        $response->assertRedirect();

        $settings = $this->service->get();
        $this->assertEquals('HTTP Update Test', $settings['business']['business_name']);
    }

    public function test_invalid_settings_rejected(): void
    {
        // pos.receipt_size was retired with the receipt settings; the payment
        // method whitelist is the live validation on this group.
        $response = $this->actingAs($this->admin())->put('/settings', [
            'pos' => ['default_payment_method' => 'cryptocurrency'],
        ]);

        $response->assertSessionHasErrors('pos.default_payment_method');
    }

    public function test_backup_settings_are_persisted(): void
    {
        $response = $this->actingAs($this->admin())->put('/settings', [
            'backup' => [
                'enabled' => true,
                'frequency' => 'weekly',
                'time' => '03:30',
                'retain_daily' => 5,
            ],
        ]);

        $response->assertSessionHas('success');

        $settings = $this->service->get();

        $this->assertTrue($settings['backup']['enabled']);
        $this->assertSame('weekly', $settings['backup']['frequency']);
        $this->assertSame('03:30', $settings['backup']['time']);
        $this->assertSame(5, $settings['backup']['retain_daily']);
    }
}
