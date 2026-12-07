<?php

namespace Tests\Feature\Printing;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Printing\PrintProfileService;
use App\Models\ReturnModel;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Phase 1/3 remediation: the print surfaces exist, resolve profiles, and the
 * preview never misrepresents real data.
 */
class PrintPageRemediationTest extends CompanyTestCase
{
    private $company;

    private $admin;

    private $saleId;

    protected function setUp(): void
    {
        parent::setUp();

        $organization = $this->organization('PPR');
        $this->company = $this->company($organization, 'PPRCO');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);

        $product = \App\Models\Product::create([
            'organization_id' => $this->company->organization_id,
            'name' => 'Page Product',
            'sku' => 'PPR-1',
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

        DB::table('company_product_stock')->insert([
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

        $this->saleId = (int) DB::table('sales')->where('company_id', $this->company->id)->max('id');
    }

    private function acting()
    {
        return $this->actingInCompany($this->admin, $this->company);
    }

    /** The receipt's print surface renders with its profiles. */
    public function test_the_receipt_print_page_renders_with_profiles(): void
    {
        app(PrintProfileService::class)->create($this->company, [
            'name' => 'Counter 58',
            'document_type' => 'sale-invoice',
            'paper_format' => 'thermal-58',
            'layout' => 'thermal',
            'is_default' => true,
        ]);

        $this->acting()
            ->get("/sales/{$this->saleId}/receipt-print")
            ->assertOk()
            ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
                ->component('sales/ReceiptPrint')
                ->where('profiles.0.name', 'Counter 58')
                ->where('document.paper.id', 'thermal-58')
                ->where('sale.invoice_number', fn ($value) => is_string($value) && $value !== ''));
    }

    /** The return print surface resolves the type's context and profiles. */
    public function test_the_return_print_page_renders_with_profiles(): void
    {
        $returnId = $this->createReturn('SALE', 'RET-PPR-1');

        app(PrintProfileService::class)->create($this->company, [
            'name' => 'Credit Note A5',
            'document_type' => 'sale-return',
            'paper_format' => 'a5',
            'layout' => 'classic',
            'is_default' => true,
        ]);

        $this->acting()
            ->get("/returns/{$returnId}/print")
            ->assertOk()
            ->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
                ->component('returns/ReturnPrint')
                ->where('document.paper.id', 'a5')
                ->where('return.return_number', 'RET-PPR-1')
                ->where('profiles.0.name', 'Credit Note A5'));
    }

    /** F-U1: "Latest real" with no records falls back honestly. */
    public function test_the_preview_reports_when_no_real_document_exists(): void
    {
        // This company has sales but no purchase bills.
        $body = $this->acting()->getJson('/company/settings/printing/preview/purchase-bill?real=1')
            ->assertOk()
            ->json();

        $this->assertFalse($body['real_available']);
        $this->assertNull($body['transaction']);
        // The sample is always present so the preview frame is not empty.
        $this->assertSame('SAMPLE-0001', $body['sample']['invoice_ref'] ?? null);
    }

    public function test_the_preview_reports_when_a_real_document_exists(): void
    {
        $body = $this->acting()->getJson('/company/settings/printing/preview/sale-invoice?real=1')
            ->assertOk()
            ->json();

        $this->assertTrue($body['real_available']);
        $this->assertNotNull($body['transaction']);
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
            'product_name' => 'Returned Product',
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
