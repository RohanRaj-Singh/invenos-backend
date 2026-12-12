<?php

namespace App\Http\Controllers;

use App\Domains\Authorization\AuthorizationService;
use App\Domains\Company\CompanyContext;
use App\Domains\Printing\DocumentRenderService;
use App\Domains\Printing\DocumentTypes;
use App\Domains\Printing\Layouts;
use App\Domains\Printing\PaperFormats;
use App\Domains\Printing\PrintProfileService;
use App\Models\PrintProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The Printing & Documents settings workspace.
 *
 * Every action goes through PrintProfileService, which validates the profile
 * against the document registries — the workspace cannot create a POS receipt
 * on A4 or point one company at another's profile.
 */
class PrintSettingsController extends Controller
{
    public function __construct(
        private readonly PrintProfileService $profiles,
        private readonly DocumentRenderService $renderer,
        private readonly CompanyContext $context,
        private readonly AuthorizationService $auth,
    ) {}

    public function index(Request $request): Response
    {
        $company = $this->context->requireCompany();
        abort_unless($this->can($request, $company, 'settings.view'), 403);

        $profileRows = [];

        foreach (array_keys(DocumentTypes::all()) as $type) {
            $profileRows[$type] = $this->profiles->listFor($company, $type);
        }

        return Inertia::render('Company/Settings/Printing', [
            'documentTypes' => DocumentTypes::all(),
            'documentGroups' => DocumentTypes::grouped(),
            'layouts' => Layouts::all(),
            'paperFormats' => PaperFormats::all(),
            'profiles' => $profileRows,
            'branding' => app(\App\Domains\Settings\Services\CompanySettingService::class)
                ->get($company)['business'] ?? [],
            'limits' => [
                'min_custom_width_mm' => PrintProfileService::MIN_CUSTOM_WIDTH_MM,
                'max_custom_width_mm' => PrintProfileService::MAX_CUSTOM_WIDTH_MM,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $company = $this->context->requireCompany();
        abort_unless($this->can($request, $company, 'settings.manage'), 403);

        $data = $this->validated($request);

        $this->profiles->create($company, $data['profile'], $data['config']);

        return back()->with('success', 'Print profile created.');
    }

    public function update(Request $request, int $profile): RedirectResponse
    {
        $company = $this->context->requireCompany();
        abort_unless($this->can($request, $company, 'settings.manage'), 403);

        // Implicit route binding runs before the company-context middleware,
        // so the model's company global scope would hide the profile and
        // produce a 404. Resolve it explicitly now that the company is known.
        $profile = PrintProfile::forCompany($company->id)->findOrFail($profile);

        $data = $this->validated($request);

        $this->profiles->update($profile, $data['profile'], $data['config']);

        return back()->with('success', 'Print profile updated.');
    }

    public function duplicate(Request $request, int $profile): RedirectResponse
    {
        $company = $this->context->requireCompany();
        abort_unless($this->can($request, $company, 'settings.manage'), 403);

        $profile = PrintProfile::forCompany($company->id)->findOrFail($profile);

        $copy = $this->profiles->duplicate($profile);

        return back()->with('success', "Duplicated as '{$copy->name}'.");
    }

    public function destroy(Request $request, int $profile): RedirectResponse
    {
        $company = $this->context->requireCompany();
        abort_unless($this->can($request, $company, 'settings.manage'), 403);

        $profile = PrintProfile::forCompany($company->id)->findOrFail($profile);

        $this->profiles->delete($profile);

        return back()->with('success', 'Print profile deleted.');
    }

    public function setDefault(Request $request, int $profile): RedirectResponse
    {
        $company = $this->context->requireCompany();
        abort_unless($this->can($request, $company, 'settings.manage'), 403);

        $profile = PrintProfile::forCompany($company->id)->findOrFail($profile);

        $this->profiles->set_default($company, $profile);

        return back()->with('success', "'{$profile->name}' is now the default.");
    }

    /**
     * Render a profile preview as JSON for the editor's live preview.
     *
     * The draft configuration is resolved the same way a real document is, so
     * the preview cannot show something the PDF would render differently. The
     * preview shows labelled sample data by default, or — with `real=1` — the
     * company's most recent actual document of that type, authorized through
     * the same company scoping as every other read.
     */
    public function preview(Request $request, string $documentType): JsonResponse
    {
        $company = $this->context->requireCompany();
        abort_unless($this->can($request, $company, 'settings.view'), 403);

        $draft = $request->input('config');

        // The editor sends the paper and layout at the top level because they
        // are profile attributes, not configuration groups. Only send keys the
        // request actually carried, so an untouched field keeps the stored value.
        $draftProfile = array_filter([
            'layout' => $request->input('layout'),
            'paper_format' => $request->input('paper_format'),
            'custom_width_mm' => $request->input('custom_width_mm'),
            'custom_height_mm' => $request->input('custom_height_mm'),
        ], fn ($value) => $value !== null && $value !== '');

        $context = $this->renderer->resolve(
            $company,
            $documentType,
            $request->integer('profile_id') ?: null,
            is_array($draft) ? $draft : null,
            false,
            $draftProfile === [] ? null : $draftProfile,
        );

        $useReal = $request->boolean('real');
        $transaction = $useReal ? $this->latestTransaction($company, $documentType) : null;

        return response()->json([
            'document' => $context,
            // The sample is always available as the honest fallback: "Latest
            // real" with no records must never render an empty document
            // labelled as actual.
            'sample' => $this->sampleTransaction($documentType),
            'transaction' => $transaction,
            'real_available' => $transaction !== null,
        ]);
    }

    /**
     * The company's most recent real document of a type, for the preview.
     *
     * Returns null when the company has none: the preview falls back to the
     * sample rather than pretending.
     *
     * @return array{data: array<string, mixed>, label: string}|null
     */
    private function latestTransaction($company, string $documentType): ?array
    {
        $record = match ($documentType) {
            'sale-invoice' => \App\Models\Sale::forCompany($company->id)
                ->with('items.product', 'customer')->latest('id')->first(),
            'purchase-bill' => \App\Models\PurchaseBill::forCompany($company->id)
                ->with('items.product', 'supplier')->latest('id')->first(),
            // A purchase-return preview must never surface the company's latest
            // sale return — the two share a table but not a document type.
            'sale-return' => \App\Models\ReturnModel::forCompany($company->id)
                ->where('type', 'SALE')->with('items.product', 'contact')->latest('id')->first(),
            'purchase-return' => \App\Models\ReturnModel::forCompany($company->id)
                ->where('type', 'PURCHASE')->with('items.product', 'contact')->latest('id')->first(),
            'payment-receipt' => \App\Models\FinancialTransaction::forCompany($company->id)
                ->with('contact', 'collectedBy')->latest('id')->first(),
            // A stitching receipt previews the company's latest real order.
            'stitching-receipt' => \App\Models\StitchingOrder::forCompany($company->id)
                ->with('items', 'contact')->latest('id')->first(),
            default => null,
        };

        if ($record === null) {
            return null;
        }

        // The document components read the transaction's own snapshot columns;
        // toArray() already carries them, so a real preview is honest data.
        return [
            'data' => $record->toArray(),
            'label' => match ($documentType) {
                'sale-invoice' => $record->invoice_number,
                'stitching-receipt' => $record->order_number,
                default => $record->return_number ?? $record->invoice_ref ?? $record->reference ?? '',
            },
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'document_type' => ['required', 'string'],
            'paper_format' => ['required', 'string'],
            'layout' => ['required', 'string'],
            'is_default' => ['sometimes', 'boolean'],
            'custom_width_mm' => ['nullable', 'numeric', 'min:0', 'max:2000'],
            'custom_height_mm' => ['nullable', 'numeric', 'min:0', 'max:2000'],
            'config' => ['nullable', 'array'],
            'config.visibility' => ['nullable', 'array'],
            'config.branding' => ['nullable', 'array'],
            'config.text' => ['nullable', 'array'],
        ]);

        return [
            'profile' => [
                'name' => $data['name'],
                'document_type' => $data['document_type'],
                'paper_format' => $data['paper_format'],
                'layout' => $data['layout'],
                'is_default' => (bool) ($data['is_default'] ?? false),
                'custom_width_mm' => $data['custom_width_mm'] ?? null,
                'custom_height_mm' => $data['custom_height_mm'] ?? null,
            ],
            'config' => $data['config'] ?? [],
        ];
    }

    private function can(Request $request, $company, string $action): bool
    {
        return $this->auth->companyAllows($request->user(), $company, 'settings.view')
            || $this->auth->companyAllows($request->user(), $company, $action);
    }

    /**
     * A clearly-labelled sample transaction for the preview.
     *
     * The amounts are obviously not a real sale — the preview banner says so —
     * but they are realistic enough to judge spacing, wrapping and totals.
     */
    private function sampleTransaction(string $documentType): array
    {
        if ($documentType === 'stitching-receipt') {
            return [
                'id' => 0,
                'order_number' => 'SAMPLE-ST-0001',
                'order_date' => now()->toDateString(),
                'created_at' => now()->toISOString(),
                'customer_name' => 'Sample Customer',
                'customer_phone' => '0300 0000000',
                'contact' => ['name' => 'Sample Customer', 'phone' => '0300 0000000', 'address' => '1 Preview Road'],
                'expected_delivery_date' => now()->addDays(5)->toDateString(),
                'priority' => 'standard',
                'production_status' => 'received',
                'payment_status' => 'partial',
                'stitching_charges' => 2200,
                'additional_charges' => 100,
                'discount' => 50,
                'total_amount' => 2250,
                'paid_amount' => 1000,
                'outstanding_balance' => 1250,
                'customer_instructions' => 'Keep the collar slightly loose.',
                'terms_snapshot' => 'Sample terms for preview only.',
                'items' => [
                    [
                        'garment_name' => 'Shalwar Kameez',
                        'quantity' => 1,
                        'unit_price' => 1500,
                        'line_total' => 1500,
                        'measurements' => [
                            ['field_id' => 1, 'code' => 'chest', 'label' => 'Chest', 'unit' => 'in', 'value' => '40'],
                            ['field_id' => 2, 'code' => 'waist', 'label' => 'Waist', 'unit' => 'in', 'value' => '34'],
                            ['field_id' => 3, 'code' => 'length', 'label' => 'Shirt Length', 'unit' => 'in', 'value' => '30'],
                        ],
                        'fabric_description' => 'Cotton',
                        'design_notes' => 'Ban collar',
                        'item_notes' => null,
                    ],
                    [
                        'garment_name' => 'Waistcoat',
                        'quantity' => 1,
                        'unit_price' => 700,
                        'line_total' => 700,
                        'measurements' => [
                            ['field_id' => 4, 'code' => 'chest', 'label' => 'Chest', 'unit' => 'in', 'value' => '38'],
                            ['field_id' => 5, 'code' => 'length', 'label' => 'Length', 'unit' => 'in', 'value' => '24'],
                        ],
                        'fabric_description' => null,
                        'design_notes' => 'Three buttons',
                        'item_notes' => null,
                    ],
                ],
            ];
        }

        $supplier = $documentType === 'purchase-bill' || $documentType === 'purchase-return';
        $return = $documentType === 'sale-return' || $documentType === 'purchase-return';
        $party = $supplier
            ? ['name' => 'Sample Supplier', 'phone' => '0300 0000000', 'address' => '1 Preview Road']
            : ['name' => 'Sample Customer', 'phone' => '0300 0000000', 'address' => '1 Preview Road'];

        return [
            'id' => 0,
            'type' => $supplier ? 'PURCHASE' : 'SALE',
            'invoice_number' => 'SAMPLE-0001',
            'invoice_ref' => 'SAMPLE-0001',
            'return_number' => 'SAMPLE-0001',
            'reference' => 'SAMPLE-0001',
            'date' => now()->toDateString(),
            'return_date' => now()->toDateString(),
            'created_at' => now()->toISOString(),
            'status' => 'completed',
            'customer_name' => 'Sample Customer',
            'supplier_name' => 'Sample Supplier',
            'customer' => ['name' => 'Sample Customer', 'phone' => '0300 0000000', 'address' => '1 Preview Road'],
            'supplier' => ['name' => 'Sample Supplier', 'phone' => '0300 0000000', 'address' => '1 Preview Road'],
            'contact' => $party,
            'created_by' => 'Sample',
            'collected_by' => ['name' => 'Sample Cashier'],
            'source' => 'preview',
            'payment_status' => 'partial',
            'payment_method' => 'cash',
            'method' => 'cash',
            'direction' => 'in',
            'amount' => 2500,
            'items' => [
                [
                    'product_name' => 'Sample Product — Long Name To Check Wrapping',
                    'packaging_name' => 'Kilogram (kg)',
                    'purchase_pack_name' => 'Carton of 12',
                    'packaging_quantity' => 2.5,
                    'purchase_quantity' => 3,
                    'unit_price' => 799.83,
                    'unit_cost' => 450,
                    'discount_pct' => 0,
                    'discount_amount' => 0,
                    'total' => 1999.58,
                    'total_cost' => 1350,
                ],
                [
                    'product_name' => 'Sample Item',
                    'packaging_name' => 'Piece',
                    'purchase_pack_name' => 'Piece',
                    'packaging_quantity' => 1,
                    'purchase_quantity' => 1,
                    'unit_price' => 250,
                    'unit_cost' => 180,
                    'discount_pct' => 10,
                    'discount_amount' => 0,
                    'total' => 225,
                    'total_cost' => 180,
                ],
            ],
            'subtotal' => $supplier ? 1530 : 2224.58,
            'discount' => 25,
            'grand_total' => $supplier ? 1505 : 2199.58,
            'amount_tendered' => 2500,
            'amount_paid' => $supplier ? 1000 : 2000,
            'advance_amount' => 0,
            'change_amount' => 300,
            'outstanding_balance' => $supplier ? 505 : 199.58,
            'refund_amount' => $return ? ($supplier ? 1505 : 2199.58) : 0,
            'refund_method' => $return ? 'cash' : null,
            'reason_note' => $return ? 'Sample return reason for preview only.' : null,
            'notes' => 'Sample document for preview only — not a real transaction.',
        ];
    }
}
