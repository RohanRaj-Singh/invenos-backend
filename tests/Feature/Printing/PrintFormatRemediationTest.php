<?php

namespace Tests\Feature\Printing;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Printing\PrintProfileService;
use App\Models\Contact;
use App\Models\FinancialTransaction;
use App\Models\ReturnModel;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Stage 4/5 remediation: paper-format aliases, custom-format compatibility,
 * bulk profile selection and return-type-correct previews.
 */
class PrintFormatRemediationTest extends CompanyTestCase
{
    private $company;

    private $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $organization = $this->organization('FMT');
        $this->company = $this->company($organization, 'FMTCO');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);

        $product = \App\Models\Product::create([
            'organization_id' => $this->company->organization_id,
            'name' => 'Format Product',
            'sku' => 'FMT-1',
            'base_unit_id' => 'piece',
            'stock_quantity' => 1000,
            'track_inventory' => true,
            'allow_negative_stock' => true,
        ]);
        $product->forceFill(['company_id' => $this->company->id])->save();

        \App\Models\SellingUnit::create([
            'product_id' => $product->id, 'name' => 'Piece', 'unit_id' => 'piece',
            'quantity' => 1, 'sale_price' => 100, 'is_default' => true,
        ]);

        \Illuminate\Support\Facades\DB::table('company_product_stock')->insert([
            'company_id' => $this->company->id, 'product_id' => $product->id,
            'stock_quantity' => 1000, 'status' => 'in-stock',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        $this->actingInCompany($this->admin, $this->company)->post('/sales', [
            'items' => [[
                'product_id' => $product->id, 'quantity' => 1, 'packaging_quantity' => 1,
                'packaging_name' => 'Piece', 'unit_price' => 100, 'total' => 100,
            ]],
            'amount_paid' => 100, 'payment_method' => 'cash',
            'payment_status' => 'paid', 'source' => 'pos',
        ]);
    }

    private function acting()
    {
        return $this->actingInCompany($this->admin, $this->company);
    }

    private function mediaBoxWidth(string $pdf): float
    {
        preg_match('/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/', $pdf, $m);

        return isset($m[3]) ? (float) $m[3] - (float) $m[1] : 0.0;
    }

    /** F-13: the 2-inch alias is a selectable format that produces 58 mm output. */
    public function test_the_2in_alias_produces_58mm_output(): void
    {
        $saleId = (int) DB::table('sales')->where('company_id', $this->company->id)->max('id');

        app(PrintProfileService::class)->create($this->company, [
            'name' => 'Two Inch Counter',
            'document_type' => 'sale-invoice',
            'paper_format' => 'thermal-2in',
            'layout' => 'thermal',
            'is_default' => true,
        ]);

        $pdf = $this->acting()->get("/sales/{$saleId}/receipt-pdf")->assertOk()->getContent();

        $this->assertEqualsWithDelta(164.409, $this->mediaBoxWidth($pdf), 1.0, 'a 2-inch roll is 58 mm wide');
    }

    /** F-13: the 3-inch alias produces 80 mm output. */
    public function test_the_3in_alias_produces_80mm_output(): void
    {
        $saleId = (int) DB::table('sales')->where('company_id', $this->company->id)->max('id');

        app(PrintProfileService::class)->create($this->company, [
            'name' => 'Three Inch Counter',
            'document_type' => 'sale-invoice',
            'paper_format' => 'thermal-3in',
            'layout' => 'thermal',
            'is_default' => true,
        ]);

        $pdf = $this->acting()->get("/sales/{$saleId}/receipt-pdf")->assertOk()->getContent();

        $this->assertEqualsWithDelta(226.772, $this->mediaBoxWidth($pdf), 1.0, 'a 3-inch roll is 80 mm wide');
    }

    /** F-4: a sale supports both paper classes, so a cut-sheet custom size is valid. */
    public function test_a_sale_profile_accepts_a_custom_sheet_size(): void
    {
        $this->acting()->post('/company/settings/printing/profiles', [
            'name' => 'Sheet Sale',
            'document_type' => 'sale-invoice',
            'paper_format' => 'custom',
            'layout' => 'classic',
            'custom_width_mm' => 100,
            'custom_height_mm' => 150,
        ])->assertSessionHasNoErrors();
    }

    /** F-4: a sheet-only type cannot take a continuous-roll custom size. */
    public function test_a_custom_roll_size_is_rejected_for_a_sheet_only_type(): void
    {
        $this->acting()->post('/company/settings/printing/profiles', [
            'name' => 'Roll Return',
            'document_type' => 'sale-return',
            'paper_format' => 'custom',
            'layout' => 'classic',
            'custom_width_mm' => 76,
        ])->assertSessionHasErrors('custom_height_mm');
    }

    /** F-4: a mixed type (payment receipt) accepts both behaviours. */
    public function test_a_mixed_type_accepts_custom_sheet_and_roll(): void
    {
        $this->acting()->post('/company/settings/printing/profiles', [
            'name' => 'Custom Slip',
            'document_type' => 'payment-receipt',
            'paper_format' => 'custom',
            'layout' => 'thermal',
            'custom_width_mm' => 76,
        ])->assertSessionHasNoErrors();

        $this->acting()->post('/company/settings/printing/profiles', [
            'name' => 'Custom Card',
            'document_type' => 'payment-receipt',
            'paper_format' => 'custom',
            'layout' => 'classic',
            'custom_width_mm' => 100,
            'custom_height_mm' => 60,
        ])->assertSessionHasNoErrors();
    }

    /** F-17: bulk PDF generation honours a selected profile. */
    public function test_bulk_pdf_generation_honours_a_selected_profile(): void
    {
        $custom = app(PrintProfileService::class)->create($this->company, [
            'name' => 'Narrow Bulk',
            'document_type' => 'sale-invoice',
            'paper_format' => 'custom',
            'custom_width_mm' => 120,
            'custom_height_mm' => 200,
            'layout' => 'classic',
            'is_default' => false,
        ]);

        $saleId = (int) DB::table('sales')->where('company_id', $this->company->id)->max('id');

        $pdf = $this->acting()->post('/sales/bulk/pdf', ['ids' => [$saleId], 'profile_id' => $custom->id])
            ->assertOk()
            ->getContent();

        $this->assertEqualsWithDelta(340.157, $this->mediaBoxWidth($pdf), 1.0, 'the bulk render used the selected profile, not the default');
    }

    /** F-3: the purchase-return preview resolves a purchase return, never a sale one. */
    public function test_the_purchase_return_preview_resolves_a_purchase_return(): void
    {
        $this->createReturn('SALE', 'RET-S-1');
        $purchaseReturnId = $this->createReturn('PURCHASE', 'RET-P-1');

        $body = $this->acting()->getJson('/company/settings/printing/preview/purchase-return?real=1')
            ->assertOk()
            ->json();

        $this->assertSame('RET-P-1', $body['transaction']['label'] ?? null, 'the purchase-return preview must show the purchase return');

        $salePreview = $this->acting()->getJson('/company/settings/printing/preview/sale-return?real=1')
            ->assertOk()
            ->json();

        $this->assertSame('RET-S-1', $salePreview['transaction']['label'] ?? null);
        $this->assertDatabaseHas('returns', ['id' => $purchaseReturnId, 'type' => 'PURCHASE']);
    }

    private function createReturn(string $type, string $number): int
    {
        $return = ReturnModel::create([
            'company_id' => $this->company->id,
            'return_number' => $number,
            'type' => $type,
            'reference_type' => \App\Models\Sale::class,
            'reference_id' => 0,
            'contact_id' => null,
            'return_date' => now()->toDateString(),
            'status' => 'completed',
            'subtotal' => 100,
            'discount' => 0,
            'grand_total' => 100,
            'refund_amount' => 100,
            'refund_method' => 'cash',
            'created_by' => 'Test',
        ]);

        DB::table('return_items')->insert([
            'return_id' => $return->id,
            'reference_item_type' => 'sale_item',
            'reference_item_id' => 0,
            'product_id' => null,
            'product_name' => "Returned ({$type})",
            'packaging_name' => 'Piece',
            'quantity' => 1,
            'base_quantity' => 1,
            'unit_price' => 100,
            'total' => 100,
            'restock' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $return->id;
    }
}
