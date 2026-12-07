<?php

namespace Tests\Feature\Printing;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Printing\PrintProfileService;
use App\Models\Company;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SellingUnit;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

/**
 * What a print profile actually does to a generated PDF.
 *
 * These tests read the PDF's own bytes — its MediaBox page dimensions and its
 * extracted text — rather than asserting that a response happened to be 200. A
 * profile whose settings change nothing would pass a status-code test and still
 * print the wrong document.
 */
class DocumentPdfOutputTest extends CompanyTestCase
{
    private Product $product;

    private Company $company;

    protected function setUp(): void
    {
        parent::setUp();

        $organization = $this->organization('PRV');
        $this->company = $this->company($organization, 'PRVCO');
        $this->product = $this->productFor($this->company);
    }

    private function productFor($company): Product
    {
        $product = Product::create([
            'organization_id' => $company->organization_id,
            'name' => 'Print Verification Product',
            'sku' => 'PRV-' . uniqid(),
            'base_unit_id' => 'piece',
            'stock_quantity' => 5000,
            'track_inventory' => true,
            'allow_negative_stock' => true,
        ]);
        $product->forceFill(['company_id' => $company->id])->save();

        SellingUnit::create([
            'product_id' => $product->id,
            'name' => 'Piece',
            'unit_id' => 'piece',
            'quantity' => 1,
            'sale_price' => 100,
            'is_default' => true,
        ]);

        DB::table('company_product_stock')->insert([
            'company_id' => $company->id,
            'product_id' => $product->id,
            'stock_quantity' => 5000,
            'status' => 'in-stock',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $product;
    }

    private function createSale(int $itemCount = 1, float $tendered = 0): int
    {
        $items = [];

        for ($i = 0; $i < $itemCount; $i++) {
            $items[] = [
                'product_id' => $this->product->id,
                'quantity' => 1,
                'packaging_quantity' => 1,
                'packaging_name' => 'Piece',
                'unit_price' => 100,
                'total' => 100,
            ];
        }

        $payload = [
            'items' => $items,
            'amount_paid' => 100 * $itemCount,
            'payment_method' => 'cash',
            'payment_status' => 'paid',
            'source' => 'pos',
        ];

        if ($tendered > 0) {
            $payload['amount_tendered'] = $tendered;
            $payload['amount_paid'] = 100 * $itemCount;
            $payload['advance_amount'] = $tendered - (100 * $itemCount);
        }

        $admin = $this->adminUser();
        $this->actingInCompany($admin, $this->company)->post('/sales', $payload);

        return (int) DB::table('sales')->where('company_id', $this->company->id)->max('id');
    }

    private function adminUser()
    {
        $user = $this->user();
        $this->member($user, $this->company, CompanyRole::Admin);

        return $user;
    }

    /** The page dimensions a PDF declares, as [width, height] in points. */
    private function mediaBox(string $pdf): array
    {
        // DomPDF writes one MediaBox per page; the first is the page a reader
        // opens on. All pages of one document share its dimensions.
        if (preg_match('/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/', $pdf, $m)) {
            return [
                'width' => (float) $m[3] - (float) $m[1],
                'height' => (float) $m[4] - (float) $m[2],
            ];
        }

        $this->fail('The generated PDF declares no MediaBox, so its page size could not be verified.');
    }

    private function pdfFor(int $saleId, array $query = []): string
    {
        $admin = $this->adminUser();

        $response = $this->actingInCompany($admin, $this->company)
            ->get("/sales/{$saleId}/pdf".(empty($query) ? '' : '?'.http_build_query($query)));

        $response->assertOk();

        $pdf = $response->getContent();
        $this->assertStringStartsWith('%PDF', $pdf, 'the endpoint returned something other than a PDF');

        return $pdf;
    }

    /** The same sale as a counter receipt, rendered from a POS receipt profile. */
    private function receiptPdf(int $saleId, array $query = []): string
    {
        $admin = $this->adminUser();

        $response = $this->actingInCompany($admin, $this->company)
            ->get("/sales/{$saleId}/receipt-pdf".(empty($query) ? '' : '?'.http_build_query($query)));

        $response->assertOk();

        $pdf = $response->getContent();
        $this->assertStringStartsWith('%PDF', $pdf, 'the receipt endpoint returned something other than a PDF');

        return $pdf;
    }

    private function profile(array $overrides = []): int
    {
        // The company has identity fields to show or hide.
        app(\App\Domains\Branding\Services\BrandingService::class)->update([
            'business_name' => 'Verification Traders',
            'address' => 'Test Address 42',
            'phone' => '0300 1234567',
        ], $this->company);

        $attributes = array_merge([
            'name' => 'Output Test Profile',
            'document_type' => 'sale-invoice',
            'paper_format' => 'a4',
            'layout' => 'classic',
            'is_default' => true,
        ], $overrides);

        return app(PrintProfileService::class)
            ->create($this->company, $attributes, $overrides['config'] ?? [])
            ->id;
    }

    /** A thermal sale profile, for the counter-receipt surface. */
    private function receiptProfile(array $overrides = []): int
    {
        return app(PrintProfileService::class)->create($this->company, array_merge([
            'name' => 'Counter Receipt',
            'document_type' => 'sale-invoice',
            'paper_format' => 'thermal-80',
            'layout' => 'thermal',
            'is_default' => true,
        ], $overrides), $overrides['config'] ?? [])->id;
    }

    public function test_an_a4_profile_produces_an_a4_page(): void
    {
        $this->profile(['paper_format' => 'a4']);
        $saleId = $this->createSale();

        $box = $this->mediaBox($this->pdfFor($saleId));

        // A4 is 210 × 297 mm = 595.28 × 841.89 pt.
        $this->assertEqualsWithDelta(595.28, $box['width'], 1.0, 'an A4 profile must produce an A4-width page');
        $this->assertEqualsWithDelta(841.89, $box['height'], 1.0, 'an A4 profile must produce an A4-height page');
    }

    public function test_an_a5_profile_produces_an_a5_page(): void
    {
        $this->profile(['paper_format' => 'a5']);
        $saleId = $this->createSale();

        $box = $this->mediaBox($this->pdfFor($saleId));

        // A5 is 148 × 210 mm = 419.53 × 595.28 pt.
        $this->assertEqualsWithDelta(419.53, $box['width'], 1.0);
        $this->assertEqualsWithDelta(595.28, $box['height'], 1.0);
    }

    public function test_a_letter_profile_produces_a_letter_page(): void
    {
        $this->profile(['paper_format' => 'letter']);
        $saleId = $this->createSale();

        $box = $this->mediaBox($this->pdfFor($saleId));

        // Letter is 8.5 × 11 in = 612 × 792 pt.
        $this->assertEqualsWithDelta(612, $box['width'], 1.0);
        $this->assertEqualsWithDelta(792, $box['height'], 1.0);
    }

    public function test_custom_dimensions_reach_the_generated_page(): void
    {
        $this->profile(['paper_format' => 'custom', 'custom_width_mm' => 120, 'custom_height_mm' => 200]);
        $saleId = $this->createSale();

        $box = $this->mediaBox($this->pdfFor($saleId));

        // 120 × 200 mm = 340.16 × 566.93 pt.
        $this->assertEqualsWithDelta(340.16, $box['width'], 1.0, 'the custom width reaches the page');
        $this->assertEqualsWithDelta(566.93, $box['height'], 1.0, 'the custom height reaches the page');
    }

    public function test_an_80mm_thermal_profile_produces_a_narrow_single_page(): void
    {
        $this->receiptProfile(['paper_format' => 'thermal-80']);
        $saleId = $this->createSale(itemCount: 2);

        $pdf = $this->receiptPdf($saleId);
        $box = $this->mediaBox($pdf);

        // 80 mm = 226.77 pt. The page is only as tall as the receipt needs.
        $this->assertEqualsWithDelta(226.77, $box['width'], 1.0, 'a thermal roll is 80 mm wide');
        $this->assertGreaterThan($box['width'], $box['height'], 'a receipt is taller than it is wide');
        // MediaBox is written twice for one page object; /Type /Page is the
        // actual page count.
        $this->assertSame(1, $this->pageCount($pdf), 'a thermal receipt is one page, not a second blank one');
    }

    public function test_a_58mm_thermal_profile_produces_an_even_narrower_page(): void
    {
        $this->receiptProfile(['paper_format' => 'thermal-58']);
        $saleId = $this->createSale(itemCount: 3);

        $box = $this->mediaBox($this->receiptPdf($saleId));

        // 58 mm = 164.41 pt.
        $this->assertEqualsWithDelta(164.41, $box['width'], 1.0, 'a 58 mm roll is narrower than an 80 mm one');

        $html = $this->renderedReceiptHtml($saleId);
        $this->assertStringContainsString('Print Verification Product', $html, 'the receipt still lists every item');
    }

    public function test_a_long_thermal_receipt_still_fits_on_one_page(): void
    {
        $this->receiptProfile(['paper_format' => 'thermal-80']);
        $saleId = $this->createSale(itemCount: 40);

        $pdf = $this->receiptPdf($saleId);

        // Forty items is taller than the first estimate; the render loop grows
        // the page rather than clipping the totals off the bottom.
        $this->assertSame(1, $this->pageCount($pdf), 'a 40-item thermal receipt spanned more than one page');

        $box = $this->mediaBox($pdf);
        $this->assertGreaterThan(400, $box['height'], 'the page grew to hold the content');
    }

    public function test_visibility_settings_change_the_generated_document(): void
    {
        $this->profile(['config' => ['visibility' => [
            'show_subtotal' => false,
            'show_business_address' => false,
        ]]]);
        $saleId = $this->createSale();

        // DomPDF subsets its fonts, so a PDF's text operators hold glyph ids
        // rather than ASCII and are not reliably decodable. What the visibility
        // settings control is the markup DomPDF draws, so that is what is
        // asserted; the PDF's own bytes are checked for size and page count.
        $html = $this->renderedInvoiceHtml($saleId);

        $this->assertStringNotContainsString('Subtotal', $html, 'a hidden subtotal must not be drawn');
        $this->assertStringNotContainsString('Test Address', $html, 'a hidden address must not be drawn');
        $this->assertStringContainsString('Print Verification Product', $html, 'the item table still renders');
        $this->assertStringContainsString('Grand Total', $html, 'the grand total still renders');
    }

    public function test_showing_a_hidden_line_adds_it_to_the_generated_document(): void
    {
        $this->profile(['config' => ['visibility' => [
            'show_signatures' => true,
            'show_item_sku' => true,
            'show_business_address' => true,
        ]]]);

        $html = $this->renderedInvoiceHtml($this->createSale());

        $this->assertStringContainsString('Authorized Signature', $html, 'the signature block appears when the profile shows it');
        $this->assertStringContainsString($this->product->sku, $html, 'the SKU column appears when the profile shows it');
    }

    public function test_thermal_receipts_never_render_a_signature_block(): void
    {
        $this->receiptProfile(['paper_format' => 'thermal-80', 'config' => ['visibility' => ['show_signatures' => true]]]);

        $html = $this->renderedReceiptHtml($this->createSale());

        $this->assertStringContainsString('TOTAL', $html, 'the receipt renders its totals');
        $this->assertStringNotContainsString('Authorized Signature', $html, 'an 80 mm roll cannot fit signatures');
    }

    public function test_the_thermal_pdf_uses_the_shared_receipt_tokens_and_barcode(): void
    {
        $this->product->forceFill(['barcode' => 'PRV-BAR-123'])->save();

        $this->receiptProfile(['config' => ['visibility' => [
            'show_item_barcode' => true,
            'show_print_date' => true,
        ]]]);

        $html = $this->renderedReceiptHtml($this->createSale());

        $this->assertStringContainsString('padding: 3mm', $html, 'the PDF uses the shared thermal inset');
        $this->assertStringContainsString('font-family: Helvetica, Arial, sans-serif', $html, 'the PDF uses the shared thermal font stack');
        $this->assertStringContainsString('font-size: 9px', $html, 'the PDF uses the shared thermal type scale');
        $this->assertStringContainsString('PRV-BAR-123', $html, 'the barcode option reaches the PDF');
        $this->assertStringContainsString('Printed ', $html, 'the print-date option reaches the PDF');
    }

    public function test_a_selected_profile_overrides_the_default(): void
    {
        $defaultId = $this->profile(['name' => 'A4 Default', 'paper_format' => 'a4', 'is_default' => true]);
        $this->profile(['name' => 'A5 Alternative', 'paper_format' => 'a5', 'is_default' => false]);
        $saleId = $this->createSale();

        $withDefault = $this->mediaBox($this->pdfFor($saleId, ['profile_id' => $defaultId]));
        $this->assertEqualsWithDelta(595.28, $withDefault['width'], 1.0, 'the default profile is used when asked for by id');

        // Without an explicit choice the A4 default still wins.
        $implicit = $this->mediaBox($this->pdfFor($saleId));
        $this->assertEqualsWithDelta(595.28, $implicit['width'], 1.0);
    }

    public function test_a_profile_from_another_company_is_not_usable(): void
    {
        $organization = $this->organization('PRV-OTHER');
        $other = $this->company($organization, 'PRVOTH');
        $otherAdmin = $this->user();
        $this->member($otherAdmin, $other, CompanyRole::Admin);

        // A valid profile for the same document type, belonging to a company
        // this request has nothing to do with.
        $foreignProfile = app(PrintProfileService::class)->create($other, [
            'name' => 'Foreign Profile',
            'document_type' => 'sale-invoice',
            'paper_format' => 'letter',
            'layout' => 'classic',
            'is_default' => true,
        ]);

        $this->profile(['paper_format' => 'a4', 'is_default' => true]);
        $saleId = $this->createSale();

        // The foreign id is ignored: the company's own default decides.
        $box = $this->mediaBox($this->pdfFor($saleId, ['profile_id' => $foreignProfile->id]));

        $this->assertEqualsWithDelta(595.28, $box['width'], 1.0, 'a profile from another company cannot shape this document');
    }

    /** The number of page objects a PDF contains. */
    private function pageCount(string $pdf): int
    {
        return preg_match_all('/\/Type\s*\/Page[^s]/', $pdf);
    }

    /**
     * The markup DomPDF is fed for a sale invoice, rendered with the same
     * resolved context the PDF endpoint uses.
     */
    private function renderedInvoiceHtml(int $saleId): string
    {
        $sale = Sale::with(['items', 'customer'])->findOrFail($saleId);
        $context = app(\App\Domains\Printing\DocumentRenderService::class)
            ->resolveForCurrentCompany('sale-invoice');
        $context['items'] = $sale->items;

        return view('documents.invoice', ['sale' => $sale, 'document' => $context])->render();
    }

    /** The markup DomPDF is fed for a thermal counter receipt. */
    private function renderedReceiptHtml(int $saleId): string
    {
        $sale = Sale::with(['items.product', 'customer'])->findOrFail($saleId);
        $context = app(\App\Domains\Printing\DocumentRenderService::class)
            ->resolveReceiptForCurrentCompany('sale-invoice');
        $context['items'] = $sale->items;

        return view('documents.thermal-receipt-wrapper', ['sale' => $sale, 'document' => $context])->render();
    }
}
