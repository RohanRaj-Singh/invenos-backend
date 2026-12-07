<?php

namespace Tests\Feature\Printing;

use App\Domains\Printing\PosReceiptProfileMerge;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PosReceiptProfileMergeTest extends TestCase
{
    use RefreshDatabase;

    private function profile(int $companyId, string $type, array $overrides = []): int
    {
        return DB::table('print_profiles')->insertGetId(array_merge([
            'company_id' => $companyId,
            'name' => 'Profile',
            'document_type' => $type,
            'paper_format' => 'a4',
            'layout' => 'classic',
            'custom_width_mm' => null,
            'custom_height_mm' => null,
            'config' => json_encode(['visibility' => ['show_signatures' => true]]),
            'defaulted_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ], $overrides));
    }

    public function test_it_moves_pos_receipt_profiles_and_keeps_the_sale_default(): void
    {
        $saleDefault = $this->profile(7, 'sale-invoice', ['name' => 'A4 Invoice', 'defaulted_at' => now()]);
        $posDefault = $this->profile(7, 'pos-receipt', [
            'name' => 'Counter Receipt',
            'paper_format' => 'thermal-80',
            'layout' => 'thermal',
            'defaulted_at' => now(),
        ]);
        $posOther = $this->profile(7, 'pos-receipt', [
            'name' => '58 mm Slip',
            'paper_format' => 'thermal-58',
            'layout' => 'thermal',
        ]);

        PosReceiptProfileMerge::run();

        $this->assertSame('sale-invoice', DB::table('print_profiles')->where('id', $posDefault)->value('document_type'));
        $this->assertNull(DB::table('print_profiles')->where('id', $posDefault)->value('defaulted_at'));
        $this->assertSame('thermal-80', DB::table('print_profiles')->where('id', $posDefault)->value('paper_format'));
        $this->assertSame(
            ['visibility' => ['show_signatures' => true]],
            json_decode(DB::table('print_profiles')->where('id', $posDefault)->value('config'), true),
        );
        $this->assertSame('sale-invoice', DB::table('print_profiles')->where('id', $posOther)->value('document_type'));
        $this->assertNotNull(DB::table('print_profiles')->where('id', $saleDefault)->value('defaulted_at'));
        $this->assertSame(
            1,
            DB::table('print_profiles')->where('company_id', 7)->where('document_type', 'sale-invoice')->whereNotNull('defaulted_at')->count(),
            'the unique default index still holds one default per type',
        );
    }

    public function test_a_receipt_default_becomes_the_sale_default_when_none_exists(): void
    {
        $posDefault = $this->profile(8, 'pos-receipt', [
            'name' => 'Only Receipt',
            'paper_format' => 'thermal-58',
            'layout' => 'thermal',
            'defaulted_at' => now(),
        ]);

        PosReceiptProfileMerge::run();

        $row = DB::table('print_profiles')->where('id', $posDefault)->first();
        $this->assertSame('sale-invoice', $row->document_type);
        $this->assertNotNull($row->defaulted_at);
    }

    public function test_running_the_merge_twice_is_safe(): void
    {
        $posDefault = $this->profile(9, 'pos-receipt', [
            'paper_format' => 'thermal-80',
            'layout' => 'thermal',
            'defaulted_at' => now(),
        ]);

        PosReceiptProfileMerge::run();
        PosReceiptProfileMerge::run();

        $this->assertSame('sale-invoice', DB::table('print_profiles')->where('id', $posDefault)->value('document_type'));
        $this->assertSame(
            1,
            DB::table('print_profiles')->where('company_id', 9)->where('document_type', 'sale-invoice')->whereNotNull('defaulted_at')->count(),
        );
    }
}
