<?php

namespace Tests\Feature\Printing;

use App\Domains\Company\Enums\CompanyRole;
use App\Domains\Printing\PrintProfileService;
use App\Models\Contact;
use App\Models\FinancialTransaction;
use App\Models\ReturnModel;
use App\Models\Sale;
use Illuminate\Support\Facades\DB;
use Tests\Feature\Company\CompanyTestCase;

/**
 * The remaining registered document types produce real PDFs.
 *
 * Sales Return, Purchase Return and Payment Receipt were registered in Phase 1
 * but had no route that rendered them. These tests drive the actual endpoints
 * and read the generated PDF's page dimensions.
 */
class AdditionalDocumentsPdfTest extends CompanyTestCase
{
    private $company;

    private $admin;

    protected function setUp(): void
    {
        parent::setUp();

        $organization = $this->organization('ADD');
        $this->company = $this->company($organization, 'ADDCO');
        $this->admin = $this->user();
        $this->member($this->admin, $this->company, CompanyRole::Admin);
    }

    private function acting()
    {
        return $this->actingInCompany($this->admin, $this->company);
    }

    private function mediaBox(string $pdf): array
    {
        if (preg_match('/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\]/', $pdf, $m)) {
            return [
                'width' => (float) $m[3] - (float) $m[1],
                'height' => (float) $m[4] - (float) $m[2],
            ];
        }

        $this->fail('The generated PDF declares no MediaBox.');
    }

    private function pageCount(string $pdf): int
    {
        return preg_match_all('/\/Type\s*\/Page[^s]/', $pdf);
    }

    public function test_a_sales_return_renders_as_a_pdf_on_its_profile_paper(): void
    {
        app(PrintProfileService::class)->create($this->company, [
            'name' => 'Custom Credit Note',
            'document_type' => 'sale-return',
            'paper_format' => 'custom',
            'custom_width_mm' => 140,
            'custom_height_mm' => 210,
            'layout' => 'classic',
            'is_default' => true,
        ]);

        $returnId = $this->createSaleReturn();

        $response = $this->acting()->get("/sales/returns/{$returnId}/pdf");
        $response->assertOk();
        $pdf = $response->getContent();
        $this->assertStringStartsWith('%PDF', $pdf);

        $box = $this->mediaBox($pdf);
        // 140 × 210 mm = 396.85 × 595.28 pt: the return follows its own profile,
        // not the sale invoice's A4.
        $this->assertEqualsWithDelta(396.85, $box['width'], 1.0);
        $this->assertEqualsWithDelta(595.28, $box['height'], 1.0);
    }

    public function test_a_purchase_return_renders_as_a_pdf(): void
    {
        $returnId = $this->createPurchaseReturn();

        $this->acting()->get("/sales/returns/{$returnId}/pdf")
            ->assertOk()
            ->assertHeader('content-type', 'application/pdf');
    }

    public function test_a_return_from_another_company_is_not_renderable(): void
    {
        $otherOrganization = $this->organization('ADD-OTHER');
        $other = $this->company($otherOrganization, 'ADDOTH');
        $otherAdmin = $this->user();
        $this->member($otherAdmin, $other, CompanyRole::Admin);

        $foreign = $this->createSaleReturn($other);

        $this->acting()->get("/sales/returns/{$foreign}/pdf")->assertNotFound();
    }

    public function test_a_payment_receipt_renders_on_sheet_paper(): void
    {
        $paymentId = $this->createPayment();

        $response = $this->acting()->get("/payments/{$paymentId}/pdf");
        $response->assertOk();
        $pdf = $response->getContent();
        $this->assertStringStartsWith('%PDF', $pdf);

        $box = $this->mediaBox($pdf);
        $this->assertEqualsWithDelta(595.28, $box['width'], 1.0, 'the default payment profile is A4');
    }

    public function test_a_payment_receipt_renders_as_a_thermal_slip_when_the_profile_is_a_roll(): void
    {
        app(PrintProfileService::class)->create($this->company, [
            'name' => 'Counter Slip',
            'document_type' => 'payment-receipt',
            'paper_format' => 'thermal-80',
            'layout' => 'thermal',
            'is_default' => true,
        ]);

        $paymentId = $this->createPayment();

        $pdf = $this->acting()->get("/payments/{$paymentId}/pdf")->assertOk()->getContent();
        $box = $this->mediaBox($pdf);

        $this->assertEqualsWithDelta(226.77, $box['width'], 1.0, 'an 80 mm slip is 80 mm wide');
        $this->assertSame(1, $this->pageCount($pdf), 'a payment slip is one page');
        $this->assertGreaterThan($box['width'], $box['height'], 'the slip is taller than it is wide');
    }

    public function test_a_payment_from_another_company_is_not_renderable(): void
    {
        $otherOrganization = $this->organization('ADD-OTH2');
        $other = $this->company($otherOrganization, 'ADDOT2');
        $otherAdmin = $this->user();
        $this->member($otherAdmin, $other, CompanyRole::Admin);

        $foreign = $this->createPayment($other);

        $this->acting()->get("/payments/{$foreign}/pdf")->assertNotFound();
    }

    /**
     * A completed sales return, built directly on the snapshot columns the
     * document reads.
     */
    private function createSaleReturn($forCompany = null): int
    {
        $company = $forCompany ?? $this->company;

        $contact = Contact::create([
            'organization_id' => $company->organization_id,
            'name' => 'Return Customer',
            'phone' => '0300 5550001',
            'roles' => ['customer'],
        ]);
        $contact->forceFill(['company_id' => $company->id])->save();

        $return = ReturnModel::create([
            'company_id' => $company->id,
            'return_number' => 'RET-S-'.uniqid(),
            'type' => 'SALE',
            'reference_type' => Sale::class,
            'reference_id' => 0,
            'contact_id' => $contact->id,
            'return_date' => now()->toDateString(),
            'status' => 'completed',
            'subtotal' => 800,
            'discount' => 0,
            'grand_total' => 800,
            'refund_amount' => 800,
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
            'quantity' => 2,
            'base_quantity' => 2,
            'unit_price' => 400,
            'total' => 800,
            'restock' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $return->id;
    }

    private function createPurchaseReturn($forCompany = null): int
    {
        $company = $forCompany ?? $this->company;

        $return = ReturnModel::create([
            'company_id' => $company->id,
            'return_number' => 'RET-P-'.uniqid(),
            'type' => 'PURCHASE',
            'reference_type' => \App\Models\PurchaseBill::class,
            'reference_id' => 0,
            'contact_id' => null,
            'return_date' => now()->toDateString(),
            'status' => 'completed',
            'subtotal' => 500,
            'discount' => 0,
            'grand_total' => 500,
            'refund_amount' => 500,
            'refund_method' => 'cash',
            'created_by' => 'Test',
        ]);

        DB::table('return_items')->insert([
            'return_id' => $return->id,
            'reference_item_type' => 'purchase_bill_item',
            'reference_item_id' => 0,
            'product_id' => null,
            'product_name' => 'Returned Stock',
            'packaging_name' => 'Carton',
            'quantity' => 1,
            'base_quantity' => 12,
            'unit_price' => 500,
            'total' => 500,
            'restock' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $return->id;
    }

    private function createPayment($forCompany = null): int
    {
        $company = $forCompany ?? $this->company;

        $contact = Contact::create([
            'organization_id' => $company->organization_id,
            'name' => 'Paying Customer',
            'phone' => '0300 5550002',
            'roles' => ['customer'],
        ]);
        $contact->forceFill(['company_id' => $company->id])->save();

        $payment = FinancialTransaction::create([
            'company_id' => $company->id,
            'contact_id' => $contact->id,
            'direction' => 'in',
            'type' => 'collection',
            'date' => now()->toDateString(),
            'amount' => 2500,
            'method' => 'cash',
            'reference' => 'PAY-'.uniqid(),
            'description' => 'Payment on account',
            'created_by' => 'Test',
        ]);

        return $payment->id;
    }
}
