<?php

namespace Tests\Feature\StandardEdition;

use App\Domains\Authorization\PermissionCatalog;
use App\Domains\Company\Enums\CompanyRole;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Feature\Company\CompanyTestCase;

class ClinicRemovalTest extends CompanyTestCase
{
    public function test_clinic_routes_are_not_registered(): void
    {
        $user = $this->user();
        $company = $this->company($this->organization('ORG-CLINIC'), 'CLINIC');
        $this->member($user, $company, CompanyRole::Admin);

        foreach ([
            '/clinic',
            '/clinic/patient/1',
            '/clinic/visit/1',
            '/api/prescriptions/1/images',
        ] as $path) {
            $this->actingInCompany($user, $company)
                ->get($path)
                ->assertNotFound();
        }
    }

    public function test_clinic_permissions_are_not_exposed(): void
    {
        $this->assertNotContains('clinic.view', PermissionCatalog::companyPermissions());
        $this->assertNotContains('clinic.manage', PermissionCatalog::companyPermissions());

        $user = $this->user();
        $company = $this->company($this->organization('ORG-CLINIC'), 'CLINIC');
        $this->member($user, $company, CompanyRole::Admin);

        $this->actingInCompany($user, $company)
            ->get('/')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->missing('permissions.clinic')
                ->missing('clinic'));
    }

    public function test_shared_erp_modules_remain_accessible(): void
    {
        $user = $this->user();
        $company = $this->company($this->organization('ORG-CLINIC'), 'CLINIC');
        $this->member($user, $company, CompanyRole::Admin);

        foreach (['/contacts', '/sales', '/inventory', '/reports'] as $path) {
            $this->actingInCompany($user, $company)
                ->get($path)
                ->assertOk();
        }
    }

    public function test_clinic_tables_remain_dormant_for_data_preservation(): void
    {
        foreach (['consultations', 'prescriptions', 'prescription_items', 'prescription_images'] as $table) {
            $this->assertTrue(Schema::hasTable($table), "Dormant table {$table} should remain.");
        }
    }

    public function test_business_reset_aborts_when_dormant_clinic_history_exists(): void
    {
        $company = $this->company($this->organization('ORG-CLINIC'), 'CLINIC');

        $patientId = DB::table('contacts')->insertGetId([
            'company_id' => $company->id,
            'type' => 'person',
            'roles' => json_encode(['customer']),
            'name' => 'Historical Patient',
            'phone' => '0300-LEGACY',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('consultations')->insert([
            'company_id' => $company->id,
            'patient_id' => $patientId,
            'visit_date' => now()->toDateString(),
            'type' => 'General Consultation',
            'status' => 'completed',
            'created_by' => 'test',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $this->artisan('invenos:reset-data', ['--force' => true])
            ->expectsOutputToContain('Reset aborted')
            ->assertExitCode(1);

        $this->assertDatabaseHas('contacts', ['id' => $patientId]);
        $this->assertSame(1, DB::table('consultations')->count());
    }
}
