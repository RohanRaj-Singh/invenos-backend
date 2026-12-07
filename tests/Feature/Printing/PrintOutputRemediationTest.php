<?php

namespace Tests\Feature\Printing;

use App\Domains\Branding\Services\BrandingService;
use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Printing\DocumentRenderService;
use App\Domains\Printing\PdfPaper;
use App\Domains\Printing\PrintProfileService;
use App\Models\Sale;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Feature\Company\CompanyTestCase;

/**
 * Stage-1 remediation checks from the December 4 audit.
 *
 * These assert properties of the generated PDF bytes (embedded images, page
 * geometry) and of the resolved context — the two places where the audit found
 * the system silently diverging from its configuration.
 */
class PrintOutputRemediationTest extends CompanyTestCase
{
    private $company;

    private $admin;

    private $sale;

    protected function setUp(): void
    {
        parent::setUp();

        $organization = $this->organization('REM');
        $this->company = $this->company($organization, 'REMCO');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);

        Storage::fake('public');
        $this->createSale();
    }

    private function createSale(): void
    {
        $product = \App\Models\Product::create([
            'organization_id' => $this->company->organization_id,
            'name' => 'Remediation Product',
            'sku' => 'REM-SKU-1',
            'barcode' => 'REM-BARCODE-123',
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
                'product_id' => $product->id, 'quantity' => 2, 'packaging_quantity' => 2,
                'packaging_name' => 'Piece', 'unit_price' => 100, 'total' => 200,
            ]],
            'amount_paid' => 200, 'payment_method' => 'cash',
            'payment_status' => 'paid', 'source' => 'pos',
        ]);

        $this->sale = Sale::with(['items.product'])->latest('id')->first();
    }

    private function acting()
    {
        return $this->actingInCompany($this->admin, $this->company);
    }

    private function uploadLogo(): string
    {
        return app(BrandingService::class)->uploadLogo(
            UploadedFile::fake()->image('logo.png', 300, 150),
            $this->company,
        );
    }

    /** F-9: the logo reaches the PDF as an embedded image, not a URL string. */
    public function test_the_company_logo_is_embedded_in_the_generated_pdf(): void
    {
        $logoUrl = $this->uploadLogo();
        $this->assertNotSame('', $logoUrl);

        $context = app(DocumentRenderService::class)->resolveForCurrentCompany('sale-invoice', null, null, true);
        $context['items'] = $this->sale->items;

        $pdf = app(\App\Domains\Printing\PdfRenderer::class)->render(
            'documents.invoice',
            ['sale' => $this->sale, 'document' => $context],
            $context,
            true,
        );

        $bytes = $pdf->output();

        $this->assertGreaterThanOrEqual(
            1,
            substr_count($bytes, '/Subtype /Image'),
            'the generated PDF contains no embedded logo image — it is rendering the logo as a link, not a picture',
        );
    }

    /** Without a logo (or with the browser-only path) nothing breaks. */
    public function test_a_document_without_a_logo_renders_without_one(): void
    {
        $context = app(DocumentRenderService::class)->resolveForCurrentCompany('sale-invoice');
        $context['items'] = $this->sale->items;

        $pdf = app(\App\Domains\Printing\PdfRenderer::class)->render(
            'documents.invoice',
            ['sale' => $this->sale, 'document' => $context],
            $context,
            true,
        );

        $bytes = $pdf->output();
        $this->assertSame(0, substr_count($bytes, '/Subtype /Image'));
        $this->assertStringStartsWith('%PDF', $bytes);
    }

    /** The filesystem path is a PDF-pipeline artifact and never reaches a browser payload. */
    public function test_the_logo_path_is_absent_from_browser_contexts(): void
    {
        $this->uploadLogo();

        $browser = app(DocumentRenderService::class)->resolveForCurrentCompany('sale-invoice');
        $pdf = app(DocumentRenderService::class)->resolveForCurrentCompany('sale-invoice', null, null, true);

        $this->assertArrayNotHasKey('business_logo_path', $browser['branding']);
        $this->assertArrayHasKey('business_logo_path', $pdf['branding']);
        $this->assertFileExists($pdf['branding']['business_logo_path']);
    }

    /** F-5: the PDF identity block follows the profile's logo width and alignment. */
    public function test_logo_width_and_alignment_reach_the_pdf_markup(): void
    {
        $this->uploadLogo();

        app(PrintProfileService::class)->create($this->company, [
            'name' => 'Centred 50mm',
            'document_type' => 'sale-invoice',
            'paper_format' => 'a4',
            'layout' => 'classic',
            'is_default' => true,
        ], ['branding' => ['logo_width_mm' => 50, 'logo_align' => 'center']]);

        $context = app(DocumentRenderService::class)->resolveForCurrentCompany('sale-invoice', null, null, true);
        $context['items'] = $this->sale->items;

        $html = view('documents.invoice', ['sale' => $this->sale, 'document' => $context])->render();

        $this->assertStringContainsString('width: 50mm', $html, 'the profile logo width must reach the PDF markup');
        $this->assertStringContainsString('margin: 0 auto', $html, 'a centred logo must be centred in the PDF markup');
    }

    /** Left remains the default when a profile has no branding config. */
    public function test_logo_defaults_to_left_alignment(): void
    {
        $this->uploadLogo();

        $context = app(DocumentRenderService::class)->resolveForCurrentCompany('sale-invoice', null, null, true);
        $context['items'] = $this->sale->items;

        $html = view('documents.invoice', ['sale' => $this->sale, 'document' => $context])->render();

        $this->assertStringNotContainsString('margin: 0 auto', $html);
        $this->assertStringContainsString('width: 34mm', $html, 'the schema default width applies');
    }

    /** F-1: the thermal estimate is width-aware. */
    public function test_the_thermal_height_estimate_depends_on_paper_width(): void
    {
        $shortName = 'Standard Product';
        $longName = 'Ultra Long Product Name That Keeps Going Well Beyond A Single Receipt Line At Narrow Widths';

        $short58 = PdfPaper::estimateThermalHeightMm(1, 58, [$shortName]);
        $long58 = PdfPaper::estimateThermalHeightMm(1, 58, [$longName]);

        $this->assertGreaterThan(
            $short58,
            $long58,
            'a wrapped long name must estimate a taller receipt than a one-line name',
        );
    }

    public function test_a_long_name_estimates_taller_on_58mm_than_80mm(): void
    {
        $longName = 'Ultra Long Product Name That Keeps Going Well Beyond A Single Receipt Line At Narrow Widths';

        $on58 = PdfPaper::estimateThermalHeightMm(1, 58, [$longName]);
        $on80 = PdfPaper::estimateThermalHeightMm(1, 80, [$longName]);

        $this->assertGreaterThan(
            $on80,
            $on58,
            'the same name wraps to more lines on a narrower roll',
        );
    }

    /** A long thermal receipt still renders as exactly one page on 58mm. */
    public function test_a_forty_item_58mm_receipt_renders_on_one_page(): void
    {
        app(PrintProfileService::class)->create($this->company, [
            'name' => '58mm Counter',
            'document_type' => 'sale-invoice',
            'paper_format' => 'thermal-58',
            'layout' => 'thermal',
            'is_default' => true,
        ]);

        $items = [];
        for ($i = 0; $i < 40; $i++) {
            $items[] = (object) [
                'product_name' => "Wrapped Product Name Number $i Which Is Deliberately Long",
                'packaging_name' => 'Piece', 'packaging_quantity' => 1,
                'unit_price' => 100, 'total' => 100, 'discount_pct' => 0, 'discount_amount' => 0,
            ];
        }
        $sale = clone $this->sale;
        $sale->setRelation('items', collect($items));

        $context = app(DocumentRenderService::class)->resolveReceiptForCurrentCompany('sale-invoice');
        $context['items'] = $items;

        $pdf = app(\App\Domains\Printing\PdfRenderer::class)->render(
            'documents.thermal-receipt-wrapper',
            ['sale' => $sale, 'document' => $context],
            $context,
            true,
        );

        $bytes = $pdf->output();
        $this->assertSame(1, preg_match_all('/\/Type\s*\/Page[^s]/', $bytes), 'a long receipt must grow its page, not spill to a second one');
        $this->assertGreaterThan(400, $this->mediaBoxHeight($bytes), 'the page grew to hold the content');
    }

    private function mediaBoxHeight(string $pdf): float
    {
        preg_match('/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/', $pdf, $m);

        return isset($m[4]) ? (float) $m[4] - (float) $m[2] : 0.0;
    }

    /** F-7: legacy business messaging survives the profile transition. */
    public function test_legacy_titles_and_messages_are_carried_into_the_context(): void
    {
        app(\App\Domains\Settings\Services\CompanySettingService::class)->update($this->company, [
            'receipt' => [
                'sale_title' => 'Sale Invoice (Legacy)',
                'purchase_title' => 'Goods Received Note',
                'header_text' => 'Thank you for shopping with us',
                'footer_text' => 'No refunds after 14 days',
                'terms_conditions' => 'All goods remain ours until paid in full',
                'show_authorized_signature' => true,
            ],
        ]);

        $sale = app(DocumentRenderService::class)->resolveForCurrentCompany('sale-invoice');
        $purchase = app(DocumentRenderService::class)->resolveForCurrentCompany('purchase-bill');

        $this->assertSame('Sale Invoice (Legacy)', $sale['config']['text']['document_title']);
        $this->assertSame('Thank you for shopping with us', $sale['config']['text']['header_text']);
        $this->assertSame('No refunds after 14 days', $sale['config']['text']['footer_text']);
        $this->assertSame('All goods remain ours until paid in full', $sale['config']['text']['terms']);
        $this->assertTrue($sale['config']['visibility']['show_signatures']);

        $this->assertSame('Goods Received Note', $purchase['config']['text']['document_title'], 'purchase-side documents carry the purchase title');
        $this->assertNotSame('Sale Invoice (Legacy)', $purchase['config']['text']['document_title']);
    }

    /** A profile's own settings win over the legacy layer. */
    public function test_profile_settings_override_legacy_messaging(): void
    {
        app(\App\Domains\Settings\Services\CompanySettingService::class)->update($this->company, [
            'receipt' => ['sale_title' => 'Legacy Title', 'header_text' => 'Legacy header'],
        ]);

        app(PrintProfileService::class)->create($this->company, [
            'name' => 'Modern',
            'document_type' => 'sale-invoice',
            'paper_format' => 'a4',
            'layout' => 'classic',
            'is_default' => true,
        ], ['text' => ['document_title' => 'Modern Title', 'header_text' => 'Modern header']]);

        $context = app(DocumentRenderService::class)->resolveForCurrentCompany('sale-invoice');

        $this->assertSame('Modern Title', $context['config']['text']['document_title']);
        $this->assertSame('Modern header', $context['config']['text']['header_text']);
    }

    /** F-14: barcode rendering follows the profile switch. */
    public function test_the_barcode_column_renders_when_the_profile_shows_it(): void
    {
        app(PrintProfileService::class)->create($this->company, [
            'name' => 'With Barcode',
            'document_type' => 'sale-invoice',
            'paper_format' => 'a4',
            'layout' => 'classic',
            'is_default' => true,
        ], ['visibility' => ['show_item_barcode' => true]]);

        $context = app(DocumentRenderService::class)->resolveForCurrentCompany('sale-invoice');
        $context['items'] = $this->sale->items;

        $html = view('documents.invoice', ['sale' => $this->sale, 'document' => $context])->render();

        $this->assertStringContainsString('Barcode', $html);
        $this->assertStringContainsString('REM-BARCODE-123', $html);
    }

    public function test_the_barcode_column_is_absent_by_default(): void
    {
        $context = app(DocumentRenderService::class)->resolveForCurrentCompany('sale-invoice');
        $context['items'] = $this->sale->items;

        $html = view('documents.invoice', ['sale' => $this->sale, 'document' => $context])->render();

        $this->assertStringNotContainsString('REM-BARCODE-123', $html);
    }
}
