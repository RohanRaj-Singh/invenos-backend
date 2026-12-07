<?php

namespace App\Domains\Printing;

use App\Domains\Company\CompanyContext;
use App\Domains\Settings\Services\CompanySettingService;
use App\Models\Company;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

/**
 * Resolves everything a document renderer needs, in one place.
 *
 * Every output path — the React print page, the Blade/DomPDF pipeline, the
 * settings preview — asks this service for its rendering context instead of
 * resolving the profile, the paper size and the visibility settings itself.
 * Without a single resolver each renderer drifts: a toggle that hides a line in
 * the browser print leaves it on the PDF.
 *
 * The context carries configuration only. Transaction data is fetched by the
 * controller that owns the authorization check, and financial values are never
 * recomputed here — they arrive from the transaction's own snapshot.
 *
 * @phpstan-type RenderContext array{
 *   document_type: string,
 *   profile: array<string, mixed>,
 *   paper: array{id: string, label: string, kind: string, widthMm: float, heightMm: ?float},
 *   layout: string,
 *   config: array{visibility: array<string, bool>, branding: array<string, mixed>, text: array<string, ?string>},
 *   branding: array<string, mixed>,
 *   profile_id: ?int,
 * }
 */
class DocumentRenderService
{
    public function __construct(
        private readonly CompanySettingService $settings,
        private readonly CompanyContext $context,
        private readonly PrintProfileService $profiles,
    ) {}

    /**
     * Resolve the context for one document.
     *
     * @param  string  $documentType  A DocumentTypes id, e.g. 'sale-invoice'.
     * @param  ?int  $profileId  A chosen profile; null uses the company's default.
     * @param  ?array<string, mixed>  $draftConfig  A profile editor's unsaved draft,
     *   overlaid on the stored configuration so the preview shows what saving
     *   would produce. Never used by a real document path.
     * @param  bool  $withFileSystemArtifacts  Add server-only keys such as the
     *   logo's absolute path. PDF rendering needs them; browser payloads must
     *   never carry them, so only the PDF pipeline passes true.
     * @param  ?array<string, mixed>  $draftProfile  The editor's unsaved paper
     *   and layout, so the preview shows the page shape that saving would
     *   produce. Only the settings preview passes this.
     * @return RenderContext
     */
    public function resolve(Company $company, string $documentType, ?int $profileId = null, ?array $draftConfig = null, bool $withFileSystemArtifacts = false, ?array $draftProfile = null): array
    {
        if (DocumentTypes::find($documentType) === null) {
            throw ValidationException::withMessages([
                'document_type' => "Unknown document type '{$documentType}'.",
            ]);
        }

        $profile = PrintProfileService::resolve($company, $documentType, $profileId);

        // The editor's unsaved paper/layout is a preview-only overlay. It is
        // applied before paper resolution so the frame matches what saving
        // would print, not the last saved profile.
        if ($draftProfile !== null) {
            $profile = self::withDraftPaperAndLayout($profile, $documentType, $draftProfile);
        }

        $paper = PaperFormats::resolveFor($profile);
        $layout = DocumentTypes::resolveLayout($documentType, $profile['layout'] ?? null);

        // A roll is a receipt whatever the stored layout says. Normalising here
        // keeps the body, the signature suppression and the PDF template in
        // agreement instead of letting a classic layout leak onto 80 mm paper.
        if ($paper['kind'] === 'roll' && in_array(Layouts::THERMAL, DocumentTypes::find($documentType)['layouts'] ?? [], true)) {
            $layout = Layouts::THERMAL;
        }

        $companySettings = $this->settings->get($company);

        // Configuration is layered, lowest wins last: the legacy `receipt`
        // settings a business configured before profiles existed, then the
        // profile's own stored settings, then — for the settings preview only —
        // the editor's unsaved draft. A layer that is never read is a toggle
        // that saves without affecting the document.
        $layers = [
            'visibility' => self::overlayLegacyReceipt(
                $companySettings['receipt'] ?? [],
                $companySettings['business'] ?? [],
                $documentType,
            ),
        ];

        // Legacy text preferences (titles, messages, terms) are a second layer:
        // they predate profiles but still describe this business's documents.
        $layers['text'] = self::overlayLegacyText(
            $companySettings['receipt'] ?? [],
            $documentType,
        );

        // Any legacy signature toggle enabled means the business wanted a
        // signature block; the profile still wins over this base layer.
        $legacySignatures = self::overlayLegacySignatures($companySettings['receipt'] ?? []);
        if ($legacySignatures !== null) {
            $layers['visibility']['show_signatures'] = $legacySignatures;
        }

        // A stored profile speaks with the business's voice, so it overlays the
        // legacy layer. A synthesized profile (no profile exists yet) only
        // fills gaps — overlaying its defaults would silence the legacy layer,
        // whose values are the business's actual history.
        $layersToApply = [];

        if ($profile['id'] !== null) {
            $layersToApply[] = $profile['config'] ?? [];
        }

        if ($draftConfig !== null) {
            $layersToApply[] = $draftConfig;
        }

        foreach ($layersToApply as $layer) {
            foreach (['visibility', 'branding', 'text'] as $group) {
                if (is_array($layer[$group] ?? null)) {
                    $layerValues = $layer[$group];

                    // A null text value means "no override" — the stored profile
                    // config is saved complete with defaults, so without this a
                    // stored null would clobber the legacy message beneath it.
                    if ($group === 'text') {
                        $layerValues = array_filter($layerValues, fn ($value) => $value !== null);
                    }

                    $layers[$group] = array_replace($layers[$group] ?? [], $layerValues);
                }
            }
        }

        $config = PrintProfileService::mergeConfig($documentType, $layers, $layout);

        $business = $companySettings['business'] ?? [];

        // A profile may override the document title, but a business with no
        // title configured still needs a heading.
        $title = $config['text']['document_title'] ?? null;
        if (is_string($title) && trim($title) !== '') {
            $business['document_title'] = trim($title);
        }

        if ($withFileSystemArtifacts) {
            $business = $this->withLogoPath($business);
        }

        return [
            'document_type' => $documentType,
            'profile_id' => $profile['id'],
            'profile_name' => $profile['name'],
            'paper' => $paper,
            'layout' => $layout,
            'config' => $config,
            'branding' => $business,
        ];
    }

    /** The context for the company currently in scope. */
    public function resolveForCurrentCompany(string $documentType, ?int $profileId = null, ?array $draftConfig = null, bool $withFileSystemArtifacts = false, ?array $draftProfile = null): array
    {
        return $this->resolve($this->context->requireCompany(), $documentType, $profileId, $draftConfig, $withFileSystemArtifacts, $draftProfile);
    }

    /**
     * Resolve a counter receipt: the requested thermal profile, the company's
     * receipt profile, or a synthesized 80 mm thermal context when none exists.
     */
    public function resolveReceiptForCurrentCompany(string $documentType, ?int $profileId = null): array
    {
        return $this->resolveReceipt($this->context->requireCompany(), $documentType, $profileId);
    }

    /**
     * @return RenderContext
     */
    public function resolveReceipt(Company $company, string $documentType, ?int $profileId = null): array
    {
        $receiptProfiles = $this->profiles->listForReceipt($company, $documentType);
        $allowed = array_map(fn (array $profile) => (int) $profile['id'], $receiptProfiles);

        $chosen = $profileId !== null && in_array($profileId, $allowed, true)
            ? $profileId
            : ($receiptProfiles[0]['id'] ?? null);

        // A company with no receipt profile still gets a receipt: overlay the
        // default profile (or the synthesized one) with 80 mm thermal paper.
        $fallback = $chosen === null
            ? ['paper_format' => 'thermal-80', 'layout' => Layouts::THERMAL]
            : null;

        return $this->resolve($company, $documentType, $chosen, null, false, $fallback);
    }

    /**
     * Overlay an editor's unsaved paper and layout onto a resolved profile.
     *
     * The profile editor lets a business change paper and layout before saving;
     * the preview must show that page, not the stored one. Invalid values fall
     * back to the type's defaults through the same resolvers the save path
     * uses, so the preview never invents a paper the type cannot print.
     *
     * @param  array<string, mixed>  $profile
     * @param  array<string, mixed>  $draft
     * @return array<string, mixed>
     */
    private static function withDraftPaperAndLayout(array $profile, string $documentType, array $draft): array
    {
        $profile['layout'] = DocumentTypes::resolveLayout(
            $documentType,
            $draft['layout'] ?? $profile['layout'] ?? null,
        );

        $requestedFormat = $draft['paper_format'] ?? $profile['paper_format'] ?? null;

        // 'custom' is a valid editor choice but is not a registry id, so it
        // bypasses resolveFormat and takes its dimensions from the draft.
        $profile['paper_format'] = $requestedFormat === 'custom'
            ? 'custom'
            : DocumentTypes::resolveFormat($documentType, $requestedFormat);

        if ($profile['paper_format'] === 'custom') {
            $profile['custom_width_mm'] = $draft['custom_width_mm'] ?? $profile['custom_width_mm'] ?? null;
            $profile['custom_height_mm'] = $draft['custom_height_mm'] ?? $profile['custom_height_mm'] ?? null;
        }

        return $profile;
    }

    /**
     * Resolve the stored logo URL to an absolute local path so DomPDF can read
     * the file without remote access.
     *
     * The URL the browser uses ("/storage/logos/x.png") and the disk path are
     * two views of one file; only the disk path may reach the PDF pipeline, and
     * a missing file simply means the document renders without a logo.
     */
    private function withLogoPath(array $branding): array
    {
        $url = $branding['business_logo'] ?? null;

        if (! is_string($url) || ! str_starts_with($url, '/storage/')) {
            return $branding;
        }

        $relative = substr($url, strlen('/storage/'));
        $disk = Storage::disk('public');

        if ($relative === '' || ! $disk->exists($relative)) {
            return $branding;
        }

        $branding['business_logo_path'] = $disk->path($relative);

        return $branding;
    }

    /**
     * A context for a page that prints on A4 but is not one of the registered
     * transaction documents — an inventory report, say.
     *
     * Reports have no profiles of their own; they follow the company's branding
     * and the legacy receipt visibility, which is what they did before profiles
     * existed. A future report-profile document type would replace this.
     */
    public function resolveReportContext(): array
    {
        $company = $this->context->requireCompany();
        $companySettings = $this->settings->get($company);

        return [
            'document_type' => 'report',
            'profile_id' => null,
            'profile_name' => 'Report — A4',
            'paper' => PaperFormats::find('a4'),
            'layout' => Layouts::CLASSIC,
            'config' => PrintProfileService::mergeConfig('sale-invoice', [
                'visibility' => self::overlayLegacyReceipt(
                    $companySettings['receipt'] ?? [],
                    $companySettings['business'] ?? [],
                    'sale-invoice',
                ),
            ]),
            'branding' => $companySettings['business'] ?? [],
        ];
    }

    /**
     * Translate the pre-profile `receipt` settings group into profile
     * visibility keys.
     *
     * Paper size is not mapped: that decision belongs to the profile now.
     *
     * @param  array<string, mixed>  $receipt
     * @param  array<string, mixed>  $business
     * @return array<string, bool>
     */
    private static function overlayLegacyReceipt(array $receipt, array $business, string $documentType): array
    {
        $visibility = [];

        // Legacy key => profile visibility key.
        $map = [
            'show_business_logo' => 'show_business_logo',
            'show_business_name' => 'show_business_name',
            'show_business_address' => 'show_business_address',
            'show_phone' => 'show_business_phone',
            'show_email' => 'show_business_email',
            'show_website' => 'show_business_website',
            'show_tax_number' => 'show_tax_number',
            'show_invoice_number' => 'show_document_number',
            'show_date' => 'show_date',
            'show_party_name' => 'show_party_name',
            'show_party_phone' => 'show_party_phone',
            'show_party_address' => 'show_party_address',
            'show_payment_status' => 'show_payment_status',
            'show_payment_method' => 'show_payment_method',
            'show_item_sku' => 'show_item_sku',
            'show_item_unit' => 'show_item_unit',
            'show_item_discount' => 'show_item_discount',
            'show_subtotal' => 'show_subtotal',
            'show_discount' => 'show_discount',
            'show_grand_total' => 'show_grand_total',
            'show_paid' => 'show_amount_applied',
            'show_remaining' => 'show_outstanding',
            'show_print_date' => 'show_print_date',
        ];

        foreach ($map as $legacyKey => $profileKey) {
            if (array_key_exists($legacyKey, $receipt)) {
                $visibility[$profileKey] = (bool) $receipt[$legacyKey];
            }
        }

        // A business with a tax number configured probably wants it on its
        // documents; one without cannot have the field anyway.
        if (! empty($business['tax_number']) && ! array_key_exists('show_tax_number', $visibility)) {
            $visibility['show_tax_number'] = true;
        }

        return $visibility;
    }

    /**
     * Legacy document titles and business messages, mapped into the profile
     * text group so a business that configured them before profiles existed
     * keeps them on its documents.
     *
     * The two title keys were per-family: `sale_title` headed sale-side
     * documents and `purchase_title` headed purchase-side ones, so the mapping
     * follows the document type rather than applying both everywhere.
     *
     * @param  array<string, mixed>  $receipt
     * @return array<string, ?string>
     */
    private static function overlayLegacyText(array $receipt, string $documentType): array
    {
        $text = [];

        $saleFamily = in_array($documentType, ['sale-invoice', 'sale-return'], true);
        $purchaseFamily = in_array($documentType, ['purchase-bill', 'purchase-return'], true);

        if ($saleFamily && ! empty($receipt['sale_title'])) {
            $text['document_title'] = (string) $receipt['sale_title'];
        }

        if ($purchaseFamily && ! empty($receipt['purchase_title'])) {
            $text['document_title'] = (string) $receipt['purchase_title'];
        }

        foreach (['header_text', 'footer_text'] as $key) {
            if (! empty($receipt[$key])) {
                $text[$key] = (string) $receipt[$key];
            }
        }

        if (! empty($receipt['terms_conditions'])) {
            $text['terms'] = (string) $receipt['terms_conditions'];
        }

        return $text;
    }

    /**
     * Legacy signature toggles, collapsed to the single block switch.
     *
     * Any one of the three enabled means the business wanted signatures; all
     * disabled or absent means the legacy layer has no opinion (null), and the
     * profile or schema default decides.
     *
     * @param  array<string, mixed>  $receipt
     */
    private static function overlayLegacySignatures(array $receipt): ?bool
    {
        $keys = ['show_customer_signature', 'show_authorized_signature', 'show_received_by'];

        $configured = array_filter(
            array_map(fn (string $key) => array_key_exists($key, $receipt) ? (bool) $receipt[$key] : null, $keys),
            fn (?bool $value) => $value !== null,
        );

        if ($configured === []) {
            return null;
        }

        return in_array(true, $configured, true);
    }
}
