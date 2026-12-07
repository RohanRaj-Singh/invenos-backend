<?php

namespace App\Domains\Printing;

use App\Models\Company;
use App\Models\PrintProfile;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Print profile management.
 *
 * A profile is the unit of print configuration: document type, paper format,
 * layout, and the visibility options the renderer reads. Every company gets a
 * default profile per document type without having to create one, so printing
 * works before it has been configured.
 *
 * The visibility schema lives here rather than in the renderer: the service
 * validates what a profile may contain, so a renderer never has to guess
 * whether a key exists or what it means.
 */
class PrintProfileService
{
    /** Custom paper width bounds, in millimetres. A till roll is 58 mm; an A3 sheet is 297 mm. */
    public const MIN_CUSTOM_WIDTH_MM = 40;
    public const MAX_CUSTOM_WIDTH_MM = 420;

    /**
     * The options a document's configuration may hold, with their defaults.
     *
     * A profile stores only what differs from these, so adding a new option
     * later does not require migrating existing profiles.
     *
     * @return array<string, array<string, mixed>>
     */
    public static function configSchema(): array
    {
        return [
            'visibility' => self::visibilityDefaults(),
            'branding' => [
                // Width of the logo in the header, in millimetres.
                'logo_width_mm' => 34,
                // left | center | right
                'logo_align' => 'left',
            ],
            'text' => [
                // Null means "use the company's configured title/footer".
                'document_title' => null,
                'header_text' => null,
                'footer_text' => null,
                'terms' => null,
            ],
        ];
    }

    /**
     * Visibility options, grouped by what they control.
     *
     * @return array<string, bool>
     */
    public static function visibilityDefaults(): array
    {
        return [
            // Business identity
            'show_business_logo' => true,
            'show_business_name' => true,
            'show_business_address' => true,
            'show_business_phone' => true,
            'show_business_email' => false,
            'show_business_website' => false,
            'show_tax_number' => false,
            // Transaction
            'show_document_number' => true,
            'show_date' => true,
            'show_time' => false,
            'show_party_name' => true,
            'show_party_phone' => true,
            'show_party_address' => false,
            'show_prepared_by' => true,
            'show_payment_status' => true,
            'show_payment_method' => false,
            // Line items
            'show_item_sku' => false,
            'show_item_barcode' => false,
            'show_item_unit' => true,
            'show_item_discount' => true,
            'show_item_price' => true,
            // Financial summary
            'show_subtotal' => true,
            'show_discount' => true,
            'show_grand_total' => true,
            'show_amount_tendered' => true,
            'show_amount_applied' => true,
            'show_advance' => true,
            'show_change' => true,
            'show_outstanding' => true,
            // Footer
            'show_header_text' => true,
            'show_footer_text' => true,
            'show_terms' => true,
            'show_signatures' => false,
            'show_print_date' => false,
        ];
    }

    /**
     * A profile's complete configuration: the stored values laid over the
     * schema defaults, with unknown keys dropped.
     *
     * @param  array<string, mixed>  $stored
     * @param  ?string  $layout  The layout this configuration will be rendered
     *   with. A thermal layout cannot show signatures, and a profile's own
     *   layout must decide that — not the document type's default, which would
     *   let a thermal payment receipt keep a signature block the renderer drops.
     * @return array{visibility: array<string, bool>, branding: array<string, mixed>, text: array<string, ?string>}
     */
    public static function mergeConfig(string $documentType, array $stored, ?string $layout = null): array
    {
        $schema = self::configSchema();
        $merged = $schema;

        foreach ($schema as $group => $defaults) {
            $provided = $stored[$group] ?? null;

            if (! is_array($provided)) {
                continue;
            }

            foreach ($provided as $key => $value) {
                // An unknown key is dropped rather than passed to the renderer,
                // so a stale or hand-edited profile cannot inject markup.
                if (! array_key_exists($key, $defaults)) {
                    continue;
                }

                $merged[$group][$key] = self::castForValidation($defaults[$key], $value);
            }
        }

        // A thermal layout cannot show a signature block: there is no room for
        // three signatures on an 80 mm roll. The effective layout decides, so
        // a profile's own thermal choice is honoured even when its document
        // type defaults to a sheet layout.
        $effectiveLayout = DocumentTypes::resolveLayout($documentType, $layout);

        if ($effectiveLayout === Layouts::THERMAL) {
            $merged['visibility']['show_signatures'] = false;
        }

        return $merged;
    }

    /**
     * Validate a configuration for storage, keeping only what was provided.
     *
     * Unlike mergeConfig, schema defaults are NOT baked in: an absent key must
     * stay absent, so "this profile has no opinion" remains distinguishable
     * from "this profile chose the default". mergeConfig applies the defaults
     * at read time.
     *
     * @param  array<string, mixed>  $config
     * @return array<string, array<string, mixed>>
     */
    public static function sanitizeConfig(string $documentType, array $config): array
    {
        $schema = self::configSchema();
        $clean = [];

        foreach (['visibility', 'branding', 'text'] as $group) {
            $provided = $config[$group] ?? null;

            if (! is_array($provided)) {
                continue;
            }

            $groupValues = [];

            foreach ($provided as $key => $value) {
                // An unknown key is dropped rather than stored, so a crafted
                // request cannot smuggle markup into a stored profile.
                if (! array_key_exists($key, $schema[$group])) {
                    continue;
                }

                // A null text value is "no override"; storing it would only
                // have to be filtered out again on every read.
                if ($group === 'text' && $value === null) {
                    continue;
                }

                $groupValues[$key] = self::castForValidation($schema[$group][$key], $value);
            }

            if ($groupValues !== []) {
                $clean[$group] = $groupValues;
            }
        }

        return $clean;
    }

    /**
     * The profile to render a document with.
     *
     * The company's default profile for the type wins; otherwise the most
     * recently used profile for that type; otherwise a synthesized default, so
     * a business that has never opened the settings can still print.
     *
     * @return array{name: string, document_type: string, paper_format: string, layout: string, custom_width_mm: ?float, custom_height_mm: ?float, config: array<string, mixed>, id: ?int, is_default: bool}
     */
    public static function resolve(Company $company, string $documentType, ?int $profileId = null): array
    {
        if (! DocumentTypes::find($documentType)) {
            throw ValidationException::withMessages([
                'document_type' => "Unknown document type '{$documentType}'.",
            ]);
        }

        $profile = $profileId !== null
            ? PrintProfile::forCompany($company->id)->where('document_type', $documentType)->find($profileId)
            : PrintProfile::forCompany($company->id)
                ->where('document_type', $documentType)
                ->orderByDesc('defaulted_at')
                ->orderByDesc('updated_at')
                ->first();

        if ($profile !== null) {
            return self::present($profile, $documentType);
        }

        // No profile yet: synthesize one from the type's defaults so printing
        // works before the settings have been touched.
        $type = DocumentTypes::find($documentType);

        return [
            'id' => null,
            'name' => $type['label'].' — Default',
            'document_type' => $documentType,
            'paper_format' => $type['defaultFormat'],
            'layout' => $type['defaultLayout'],
            'custom_width_mm' => null,
            'custom_height_mm' => null,
            'config' => self::mergeConfig($documentType, []),
            'is_default' => true,
        ];
    }

    /**
     * Create a profile, validating it against the registries.
     *
     * @param  array<string, mixed>  $attributes
     * @param  array<string, mixed>  $config
     */
    public function create(Company $company, array $attributes, array $config = []): PrintProfile
    {
        $validated = $this->validate($attributes, $company);

        return DB::transaction(function () use ($company, $validated, $config) {
            $profile = new PrintProfile;
            $profile->company_id = $company->id;
            $profile->name = $validated['name'];
            $profile->document_type = $validated['document_type'];
            $profile->paper_format = $validated['paper_format'];
            $profile->layout = $validated['layout'];
            $profile->custom_width_mm = $validated['custom_width_mm'];
            $profile->custom_height_mm = $validated['custom_height_mm'];
            $profile->config = self::sanitizeConfig($validated['document_type'], $config);
            $profile->save();

            if ($validated['is_default']) {
                $this->set_default($company, $profile);
            }

            return $profile->fresh();
        });
    }

    /**
     * Update a profile.
     *
     * @param  array<string, mixed>  $attributes
     * @param  array<string, mixed>  $config
     */
    public function update(PrintProfile $profile, array $attributes, array $config = []): PrintProfile
    {
        $validated = $this->validate($attributes, $profile->company);

        return DB::transaction(function () use ($profile, $validated, $config) {
            $profile->name = $validated['name'];
            $profile->document_type = $validated['document_type'];
            $profile->paper_format = $validated['paper_format'];
            $profile->layout = $validated['layout'];
            $profile->custom_width_mm = $validated['custom_width_mm'];
            $profile->custom_height_mm = $validated['custom_height_mm'];
            $profile->config = self::sanitizeConfig($validated['document_type'], $config);
            $profile->save();

            if ($validated['is_default']) {
                $this->set_default($profile->company, $profile);
            }

            return $profile->fresh();
        });
    }

    /** Copy a profile, including its configuration, as a non-default draft. */
    public function duplicate(PrintProfile $profile, ?string $name = null): PrintProfile
    {
        $copy = $profile->replicate();
        $copy->name = $name ?? ($profile->name.' (copy)');
        $copy->defaulted_at = null;
        $copy->save();

        return $copy->fresh();
    }

    /** Make a profile its document type's default, unsetting the previous one. */
    public function set_default(Company $company, PrintProfile $profile): void
    {
        if ($profile->company_id !== $company->id) {
            throw ValidationException::withMessages([
                'profile' => 'That profile belongs to a different company.',
            ]);
        }

        try {
            DB::transaction(function () use ($company, $profile) {
                PrintProfile::forCompany($company->id)
                    ->where('document_type', $profile->document_type)
                    ->where('id', '!=', $profile->id)
                    ->update(['defaulted_at' => null]);

                $profile->forceFill(['defaulted_at' => now()])->save();
            });
        } catch (QueryException $e) {
            // Two users setting different defaults at the same instant: the
            // index decides, so the company still ends up with exactly one.
            if ($e->getCode() !== '23000') {
                throw $e;
            }
        }
    }

    /** Delete a profile, promoting the most recent remaining one to default. */
    public function delete(PrintProfile $profile): void
    {
        $wasDefault = $profile->is_default;
        $type = $profile->document_type;
        $company = $profile->company;

        $profile->delete();

        if (! $wasDefault) {
            return;
        }

        $replacement = PrintProfile::forCompany($company->id)
            ->where('document_type', $type)
            ->orderByDesc('updated_at')
            ->first();

        if ($replacement !== null) {
            $this->set_default($company, $replacement);
        }
    }

    /**
     * Every profile a company holds for one document type, default first.
     *
     * @return array<int, array<string, mixed>>
     */
    public function listFor(Company $company, string $documentType): array
    {
        return PrintProfile::forCompany($company->id)
            ->where('document_type', $documentType)
            ->orderByDesc('defaulted_at')
            ->orderBy('name')
            ->get()
            ->map(fn (PrintProfile $p) => self::present($p, $documentType))
            ->all();
    }

    /**
     * The profiles that can print a counter receipt: a roll, or an explicitly
     * thermal layout. Default first, then most recently used.
     *
     * @return array<int, array<string, mixed>>
     */
    public function listForReceipt(Company $company, string $documentType): array
    {
        return PrintProfile::forCompany($company->id)
            ->where('document_type', $documentType)
            ->orderByDesc('defaulted_at')
            ->orderByDesc('updated_at')
            ->get()
            ->map(fn (PrintProfile $p) => self::present($p, $documentType))
            ->filter(fn (array $profile) => self::isReceiptProfile($profile))
            ->values()
            ->all();
    }

    /** Whether a presented profile is shaped for a receipt rather than a sheet. */
    public static function isReceiptProfile(array $profile): bool
    {
        if (($profile['layout'] ?? null) === Layouts::THERMAL) {
            return true;
        }

        return PaperFormats::resolveFor($profile)['kind'] === 'roll';
    }

    /**
     * @param  array<string, mixed>  $profile
     * @return array<string, mixed>
     */
    public static function present(PrintProfile $profile, string $documentType): array
    {
        $paper = PaperFormats::resolveFor([
            'paper_format' => $profile->paper_format,
            'custom_width_mm' => $profile->custom_width_mm,
            'custom_height_mm' => $profile->custom_height_mm,
        ]);

        return [
            'id' => $profile->id,
            'name' => $profile->name,
            'document_type' => $documentType,
            'paper_format' => $profile->paper_format,
            'paper_label' => $paper['label'],
            'paper_kind' => $paper['kind'],
            'layout' => $profile->layout,
            'layout_label' => Layouts::find($profile->layout)['label'] ?? $profile->layout,
            'custom_width_mm' => $profile->custom_width_mm,
            'custom_height_mm' => $profile->custom_height_mm,
            'config' => self::mergeConfig($documentType, $profile->config ?? [], $profile->layout),
            'is_default' => $profile->is_default,
        ];
    }

    /**
     * @param  array<string, mixed>  $attributes
     * @return array{name: string, document_type: string, paper_format: string, layout: string, custom_width_mm: ?float, custom_height_mm: ?float, is_default: bool}
     */
    private function validate(array $attributes, Company $company): array
    {
        $documentType = (string) ($attributes['document_type'] ?? '');
        $type = DocumentTypes::find($documentType);

        if ($type === null) {
            throw ValidationException::withMessages([
                'document_type' => "Unknown document type '{$documentType}'.",
            ]);
        }

        $formatId = (string) ($attributes['paper_format'] ?? $type['defaultFormat']);
        $layout = (string) ($attributes['layout'] ?? $type['defaultLayout']);

        // A profile cannot ask for a paper size or layout its document type
        // cannot use: a POS receipt on A4, or an invoice on an 80 mm roll.
        if (! DocumentTypes::supportsFormat($documentType, $formatId) && $formatId !== 'custom') {
            throw ValidationException::withMessages([
                'paper_format' => "The {$type['label']} cannot be printed on {$formatId}.",
            ]);
        }

        if (! in_array($layout, $type['layouts'], true)) {
            throw ValidationException::withMessages([
                'layout' => "The {$type['label']} cannot use the {$layout} layout.",
            ]);
        }

        $width = isset($attributes['custom_width_mm']) && $attributes['custom_width_mm'] !== null
            ? (float) $attributes['custom_width_mm']
            : null;
        $height = isset($attributes['custom_height_mm']) && $attributes['custom_height_mm'] !== null
            ? (float) $attributes['custom_height_mm']
            : null;

        if ($formatId === 'custom') {
            if ($width === null || $width < self::MIN_CUSTOM_WIDTH_MM || $width > self::MAX_CUSTOM_WIDTH_MM) {
                throw ValidationException::withMessages([
                    'custom_width_mm' => 'Custom width must be between '
                        .self::MIN_CUSTOM_WIDTH_MM.' mm and '.self::MAX_CUSTOM_WIDTH_MM.' mm.',
                ]);
            }

            if ($height !== null && ($height < 20 || $height > 2000)) {
                throw ValidationException::withMessages([
                    'custom_height_mm' => 'Custom height must be between 20 mm and 2000 mm.',
                ]);
            }

            // Custom dimensions must respect the paper class the document type
            // supports: a height makes the page a cut sheet, no height makes it
            // a continuous roll. A receipt type has no sheet stock; an invoice
            // type has no roll — custom sizes do not get to invent either.
            $kinds = array_filter(array_map(
                fn (string $id) => PaperFormats::find($id)['kind'] ?? null,
                $type['formats'],
            ));

            $onlyRolls = $kinds !== [] && ! in_array('sheet', $kinds, true);
            $onlySheets = $kinds !== [] && ! in_array('roll', $kinds, true);

            if ($onlyRolls && $height !== null) {
                throw ValidationException::withMessages([
                    'custom_height_mm' => "The {$type['label']} prints on continuous rolls — omit the custom height.",
                ]);
            }

            if ($onlySheets && $height === null) {
                throw ValidationException::withMessages([
                    'custom_height_mm' => "The {$type['label']} prints on cut sheets — set a custom height.",
                ]);
            }
        } else {
            // A named format carries its own dimensions; ignoring whatever the
            // client sent keeps the profile consistent with the registry.
            $width = null;
            $height = null;
        }

        $name = trim((string) ($attributes['name'] ?? ''));

        if ($name === '') {
            throw ValidationException::withMessages([
                'name' => 'A profile needs a name.',
            ]);
        }

        if (mb_strlen($name) > 100) {
            throw ValidationException::withMessages([
                'name' => 'The profile name must be 100 characters or fewer.',
            ]);
        }

        // The default flag is honoured only for the company that owns it; a
        // crafted request cannot steal the default of another company's type.
        $isDefault = (bool) ($attributes['is_default'] ?? false);

        return [
            'name' => $name,
            'document_type' => $documentType,
            'paper_format' => $formatId,
            'layout' => DocumentTypes::resolveLayout($documentType, $layout),
            'custom_width_mm' => $width,
            'custom_height_mm' => $height,
            'is_default' => $isDefault,
        ];
    }

    private static function castForValidation(mixed $default, mixed $value): mixed
    {
        if (is_bool($default)) {
            return (bool) $value;
        }

        if (is_int($default)) {
            return (int) $value;
        }

        if (is_float($default)) {
            return (float) $value;
        }

        if (is_string($default)) {
            $value = is_scalar($value) ? (string) $value : '';

            // Nothing the user types reaches the document as markup.
            return strip_tags($value);
        }

        return $value;
    }
}
