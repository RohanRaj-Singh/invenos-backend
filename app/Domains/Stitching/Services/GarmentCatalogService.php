<?php

namespace App\Domains\Stitching\Services;

use App\Domains\Stitching\GarmentCatalog;
use App\Models\Company;
use App\Models\StitchingGarmentType;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Installs catalog templates into one company.
 *
 * Installation is copy-once: a template's garment type and fields are created
 * through the normal measurement service, then belong to the company and can
 * be renamed, reordered, deactivated or extended. Re-running never overwrites
 * them and never duplicates them.
 */
class GarmentCatalogService
{
    public function __construct(
        private readonly StitchingMeasurementService $measurements,
    ) {}

    /**
     * Install every template. Conflicts with a same-named custom garment are
     * reported, not resolved by renaming or overwriting that garment.
     *
     * @return array{installed: array<int, array<string, mixed>>, skipped: array<int, array<string, mixed>>, conflicts: array<int, array<string, mixed>>}
     */
    public function installAll(Company $company): array
    {
        return DB::transaction(function () use ($company) {
            $result = ['installed' => [], 'skipped' => [], 'conflicts' => []];
            $sortOrder = 0;

            foreach (GarmentCatalog::all() as $template) {
                $outcome = $this->installOne($company, $template, $sortOrder++);

                $bucket = match ($outcome['status']) {
                    'installed' => 'installed',
                    'already_installed' => 'skipped',
                    default => 'conflicts',
                };

                $result[$bucket][] = $outcome;
            }

            return $result;
        });
    }

    /**
     * Install one template by its stable key.
     *
     * @return array<string, mixed>
     */
    public function install(Company $company, string $templateKey): array
    {
        $template = GarmentCatalog::find($templateKey);

        if ($template === null) {
            throw ValidationException::withMessages([
                'template' => 'Unknown garment template.',
            ]);
        }

        $index = array_search($templateKey, GarmentCatalog::keys(), true);

        return DB::transaction(fn () => $this->installOne($company, $template, (int) $index));
    }

    /**
     * Catalog templates with this company's installed/conflict state, for the
     * garment-types screen.
     *
     * @return array<int, array<string, mixed>>
     */
    public function templatesForCompany(Company $company): array
    {
        $existing = StitchingGarmentType::forCompany($company->id)
            ->get(['id', 'name', 'catalog_key']);

        $byKey = $existing->whereNotNull('catalog_key')->keyBy('catalog_key');
        $byName = $existing->whereNull('catalog_key')->keyBy('name');

        return array_values(array_map(function (array $template) use ($byKey, $byName) {
            $installed = $byKey->get($template['key']);
            $conflict = $installed === null ? $byName->get($template['name']) : null;

            return [
                'key' => $template['key'],
                'name' => $template['name'],
                'category' => $template['category'],
                'category_label' => $template['category_label'],
                'description' => $template['description'],
                'field_count' => count($template['fields']),
                'unit' => $template['unit'],
                'installed' => $installed !== null,
                'conflict' => $conflict !== null,
                'garment_type_id' => $installed?->id ?? $conflict?->id,
            ];
        }, GarmentCatalog::all()));
    }

    /**
     * @param  array<string, mixed>  $template
     * @return array<string, mixed>
     */
    private function installOne(Company $company, array $template, int $sortOrder): array
    {
        $installed = StitchingGarmentType::forCompany($company->id)
            ->where('catalog_key', $template['key'])
            ->first();

        if ($installed !== null) {
            return [
                'status' => 'already_installed',
                'key' => $template['key'],
                'name' => $installed->name,
                'garment_type_id' => $installed->id,
                'field_count' => $installed->measurementFields()->count(),
                'message' => "{$installed->name} is already installed.",
            ];
        }

        $conflict = StitchingGarmentType::forCompany($company->id)
            ->where('name', $template['name'])
            ->first();

        if ($conflict !== null) {
            return [
                'status' => 'conflict',
                'key' => $template['key'],
                'name' => $template['name'],
                'garment_type_id' => $conflict->id,
                'field_count' => 0,
                'message' => "A garment type named \"{$template['name']}\" already exists without a catalog key. "
                    .'Rename or remove it before installing this template.',
            ];
        }

        $type = $this->measurements->createGarmentType($company, [
            'name' => $template['name'],
            'code' => $template['key'],
            'catalog_key' => $template['key'],
            'description' => $template['description'] ?: null,
            'is_active' => true,
            'sort_order' => $sortOrder,
        ]);

        foreach ($template['fields'] as $index => $field) {
            $this->measurements->createField($type, [
                'code' => $field['code'],
                'label' => $field['label'],
                'unit' => $template['unit'],
                'help_text' => $field['help'],
                'sort_order' => $index,
                'is_required' => false,
                'is_active' => true,
            ]);
        }

        return [
            'status' => 'installed',
            'key' => $template['key'],
            'name' => $type->name,
            'garment_type_id' => $type->id,
            'field_count' => count($template['fields']),
            'message' => "{$type->name} installed with ".count($template['fields']).' measurement fields.',
        ];
    }
}
