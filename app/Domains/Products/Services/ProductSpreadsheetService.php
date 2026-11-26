<?php

namespace App\Domains\Products\Services;

use App\Domains\Products\DTOs\CreateProductData;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Reader\Csv as CsvReader;
use PhpOffice\PhpSpreadsheet\Reader\Xls as XlsReader;
use PhpOffice\PhpSpreadsheet\Reader\Xlsx as XlsxReader;

/**
 * Reads spreadsheet uploads and turns mapped rows into products.
 *
 * Every created product goes through ProductService::create() so import behaves
 * exactly like manual creation: selling units, opening stock movement, status,
 * and adoption into the active company only.
 */
class ProductSpreadsheetService
{
    public const MAX_ROWS = 5000;

    public const ALLOWED_EXTENSIONS = ['xlsx', 'xls', 'csv'];

    /** Importable fields, in display order, with their human label. */
    public const FIELDS = [
        'name' => 'Name',
        'sku' => 'SKU',
        'barcode' => 'Barcode',
        'category' => 'Category',
        'description' => 'Description',
        'base_unit_id' => 'Base Unit',
        'sale_price' => 'Selling Price',
        'default_purchase_cost' => 'Purchase Price',
        'opening_stock' => 'Opening Stock',
        'low_stock_threshold' => 'Low Stock Threshold',
        'track_inventory' => 'Track Inventory',
        'supplier_name' => 'Supplier',
        'location' => 'Location',
    ];

    private const REQUIRED = ['name', 'sku'];

    /** Header aliases accepted by auto-detection, lowercased. */
    private const ALIASES = [
        'name' => ['name', 'product name', 'product', 'item', 'item name', 'title'],
        'sku' => ['sku', 'code', 'product code', 'item code', 'sku code'],
        'barcode' => ['barcode', 'bar code', 'ean', 'upc'],
        'category' => ['category', 'product category', 'group', 'type'],
        'description' => ['description', 'details', 'notes'],
        'base_unit_id' => ['base unit', 'unit', 'uom', 'base_unit', 'measurement unit'],
        'sale_price' => ['sale price', 'selling price', 'price', 'sell price', 'retail price', 'sale_price'],
        'default_purchase_cost' => ['purchase price', 'cost', 'purchase cost', 'buy price', 'default_purchase_cost'],
        'opening_stock' => ['opening stock', 'stock', 'quantity', 'qty', 'opening balance', 'stock quantity'],
        'low_stock_threshold' => ['low stock threshold', 'low stock', 'reorder level', 'threshold'],
        'track_inventory' => ['track inventory', 'track stock', 'track_inventory'],
        'supplier_name' => ['supplier', 'supplier name', 'vendor'],
        'location' => ['location', 'shelf', 'bin', 'warehouse'],
    ];

    public function __construct(
        private readonly ProductService $products,
        private readonly ProductUnitService $units,
    ) {}

    // ── Reading ──────────────────────────────────────────────────────────

    /**
     * @return array{headers: string[], rows: array<int, array<int, string>>}
     */
    public function read(string $path, string $extension): array
    {
        $reader = match (strtolower($extension)) {
            'xlsx' => new XlsxReader(),
            'xls' => new XlsReader(),
            'csv' => $this->csvReader(),
            default => throw new \InvalidArgumentException('Unsupported file type.'),
        };

        $sheet = $reader->load($path)->getActiveSheet();
        $grid = $sheet->toArray(null, true, false, false);

        if ($grid === []) {
            return ['headers' => [], 'rows' => []];
        }

        $headers = array_map(
            fn ($value) => trim((string) ($value ?? '')),
            array_shift($grid),
        );

        $rows = array_values(array_filter($grid, fn (array $row) => $this->rowIsBlank($row) === false));

        if (count($rows) > self::MAX_ROWS) {
            throw new \InvalidArgumentException(
                'This file has more than ' . self::MAX_ROWS . ' rows. Split it into smaller files.',
            );
        }

        return ['headers' => $headers, 'rows' => array_map(fn (array $row) => array_values($row), $rows)];
    }

    private function csvReader(): CsvReader
    {
        $reader = new CsvReader();
        $reader->setInputEncoding('UTF-8');

        return $reader;
    }

    private function rowIsBlank(array $row): bool
    {
        foreach ($row as $value) {
            if (trim((string) ($value ?? '')) !== '') {
                return false;
            }
        }

        return true;
    }

    // ── Mapping ──────────────────────────────────────────────────────────

    /**
     * Guess a field → column-index mapping from the header row.
     * Ambiguous headers keep the first match so the user can override it.
     *
     * @return array<string, int|null>
     */
    public function detectMapping(array $headers): array
    {
        $normalised = array_map(fn ($header) => strtolower(trim((string) $header)), $headers);
        $mapping = [];

        foreach (array_keys(self::FIELDS) as $field) {
            $mapping[$field] = null;
        }

        foreach (self::ALIASES as $field => $aliases) {
            foreach ($normalised as $index => $header) {
                if ($header !== '' && in_array($header, $aliases, true)) {
                    $mapping[$field] = $index;
                    break;
                }
            }
        }

        return $mapping;
    }

    /**
     * @return array<string, int|null>
     */
    public function normaliseMapping(array $mapping): array
    {
        $normalised = [];

        foreach (array_keys(self::FIELDS) as $field) {
            $value = $mapping[$field] ?? null;
            $normalised[$field] = $value === null || $value === '' ? null : (int) $value;
        }

        return $normalised;
    }

    public function missingRequiredFields(array $mapping): array
    {
        return array_values(array_filter(
            self::REQUIRED,
            fn (string $field) => ($mapping[$field] ?? null) === null,
        ));
    }

    // ── Validation ───────────────────────────────────────────────────────

    /**
     * Validate every row and return the plan the wizard previews.
     *
     * @return array{
     *   rows: array<int, array{index:int, values:array<string,string|null>, errors:string[], warnings:string[]}>,
     *   totals: array{rows:int, valid:int, invalid:int, duplicate:int, missing_required:int}
     * }
     */
    public function validateRows(array $rows, array $mapping, int $organizationId): array
    {
        $mapped = $this->mapRows($rows, $mapping);
        $seenSkus = [];
        $seenBarcodes = [];
        $validated = [];

        $existingSkus = $this->existingValues('sku', $organizationId);
        $existingBarcodes = $this->existingValues('barcode', $organizationId);

        $totals = ['rows' => count($mapped), 'valid' => 0, 'invalid' => 0, 'duplicate' => 0, 'missing_required' => 0];

        foreach ($mapped as $index => $values) {
            $errors = [];
            $warnings = [];

            $name = trim((string) ($values['name'] ?? ''));
            $sku = trim((string) ($values['sku'] ?? ''));
            $barcode = trim((string) ($values['barcode'] ?? ''));

            if ($name === '') {
                $errors[] = 'Name is required.';
                $totals['missing_required']++;
            }

            if ($sku === '') {
                $errors[] = 'SKU is required.';
                $totals['missing_required']++;
            }

            foreach (['sale_price', 'default_purchase_cost', 'opening_stock', 'low_stock_threshold'] as $numeric) {
                $raw = trim((string) ($values[$numeric] ?? ''));

                if ($raw === '') {
                    continue;
                }

                if (! is_numeric($raw)) {
                    $errors[] = self::FIELDS[$numeric] . ' must be a number.';
                    continue;
                }

                if ((float) $raw < 0) {
                    $errors[] = self::FIELDS[$numeric] . ' cannot be negative.';
                }
            }

            if ($sku !== '') {
                if ($errors === []) {
                    if (isset($seenSkus[$sku])) {
                        $errors[] = "SKU {$sku} appears more than once in this file.";
                        $totals['duplicate']++;
                    } elseif (in_array($sku, $existingSkus, true)) {
                        $warnings[] = "SKU {$sku} already exists and will be skipped.";
                        $totals['duplicate']++;
                    } else {
                        $seenSkus[$sku] = $index;
                    }
                }
            }

            if ($barcode !== '') {
                if (in_array($barcode, $existingBarcodes, true)) {
                    $warnings[] = "Barcode {$barcode} already exists and this row will be skipped.";
                }

                $seenBarcodes[$barcode] = true;
            }

            if ($errors === [] && $warnings === []) {
                $totals['valid']++;
            } else {
                $totals['invalid']++;
            }

            $validated[] = [
                'index' => $index,
                'values' => $values,
                'errors' => $errors,
                'warnings' => $warnings,
            ];
        }

        return ['rows' => $validated, 'totals' => $totals];
    }

    /**
     * @return array<int, array<string, string|null>>
     */
    private function mapRows(array $rows, array $mapping): array
    {
        $mapped = [];

        foreach ($rows as $index => $row) {
            $record = [];

            foreach (array_keys(self::FIELDS) as $field) {
                $column = $mapping[$field] ?? null;
                $value = $column === null ? null : ($row[$column] ?? null);
                $record[$field] = $value === null ? null : trim((string) $value);
            }

            $mapped[$index] = $record;
        }

        return $mapped;
    }

    private function existingValues(string $column, int $organizationId): array
    {
        return Product::withTrashed()
            ->withArchived()
            ->where('organization_id', $organizationId)
            ->whereNotNull($column)
            ->pluck($column)
            ->map(fn ($value) => (string) $value)
            ->all();
    }

    // ── Import ───────────────────────────────────────────────────────────

    /**
     * Create products for the rows that validate cleanly and are not skipped.
     *
     * @return array{imported:int, skipped:int, failed:int, messages:array<int, string>}
     */
    public function import(
        array $rows,
        array $mapping,
        int $organizationId,
        ?User $user = null,
        array $skipRows = [],
    ): array {
        $validation = $this->validateRows($rows, $mapping, $organizationId);
        $mapped = $this->mapRows($rows, $mapping);

        $messages = [];
        $imported = 0;
        $skipped = 0;
        $failed = 0;

        foreach ($validation['rows'] as $row) {
            $index = $row['index'];

            if (in_array($index, $skipRows, true)) {
                $skipped++;
                $messages[$index] = 'Skipped.';
                continue;
            }

            if ($row['errors'] !== [] || $row['warnings'] !== []) {
                $skipped++;
                $messages[$index] = implode(' ', array_merge($row['errors'], $row['warnings']));
                continue;
            }

            try {
                $this->createProduct($mapped[$index], $organizationId, $user);
                $imported++;
            } catch (\Throwable $exception) {
                $failed++;
                $messages[$index] = $exception->getMessage();
            }
        }

        return compact('imported', 'skipped', 'failed', 'messages');
    }

    private function createProduct(array $values, int $organizationId, ?User $user): void
    {
        $categoryId = null;
        $categoryName = trim((string) ($values['category'] ?? ''));

        if ($categoryName !== '') {
            $category = Category::query()
                ->withoutGlobalScope('organization')
                ->where('organization_id', $organizationId)
                ->whereRaw('LOWER(name) = ?', [strtolower($categoryName)])
                ->first();

            $category ??= Category::create([
                'organization_id' => $organizationId,
                'name' => $categoryName,
            ]);

            $categoryId = $category->id;
        }

        $baseUnit = $this->normaliseUnitId($values['base_unit_id'] ?? null);
        $trackInventory = $this->parseBoolean($values['track_inventory'] ?? null);

        $this->products->create(new CreateProductData(
            name: trim((string) $values['name']),
            sku: trim((string) $values['sku']),
            barcode: $this->nullIfBlank($values['barcode']),
            categoryId: $categoryId,
            description: (string) ($values['description'] ?? ''),
            baseUnitId: $baseUnit,
            trackInventory: $trackInventory,
            lowStockThreshold: $this->floatOr($values['low_stock_threshold'], 10),
            stockQuantity: $this->floatOr($values['opening_stock'], 0),
            defaultPurchaseCost: $this->nullableFloat($values['default_purchase_cost']),
            supplierName: $this->nullIfBlank($values['supplier_name']),
            location: $this->nullIfBlank($values['location']),
            createdBy: $user?->name,
            sellingUnits: $this->sellingUnits($values),
        ));
    }

    private function sellingUnits(array $values): array
    {
        $price = $this->nullableFloat($values['sale_price']);

        if ($price === null) {
            return [];
        }

        $baseUnit = $this->normaliseUnitId($values['base_unit_id'] ?? null);

        return [[
            'name' => $this->units->resolveDisplayUnit($baseUnit),
            'unit_id' => $baseUnit,
            'quantity' => 1,
            'sale_price' => $price,
            'is_default' => true,
        ]];
    }

    /**
     * Match a spreadsheet unit label ("Piece", "kg", "Kilogram (kg)") to the
     * unit id the rest of the app stores. Unknown labels fall back to "piece".
     */
    private function normaliseUnitId(?string $value): string
    {
        $value = strtolower(trim((string) $value));

        if ($value === '') {
            return 'piece';
        }

        foreach ($this->units->getUnitOptions() as $option) {
            $id = strtolower((string) ($option['value'] ?? $option['id'] ?? ''));

            if ($id !== '' && ($id === $value || str_starts_with($value, $id))) {
                return $id;
            }
        }

        return 'piece';
    }

    private function parseBoolean(?string $value): bool
    {
        if ($value === null || trim($value) === '') {
            return true;
        }

        return in_array(strtolower(trim($value)), ['1', 'yes', 'true', 'y'], true);
    }

    private function nullIfBlank(?string $value): ?string
    {
        $value = trim((string) $value);

        return $value === '' ? null : $value;
    }

    private function nullableFloat(?string $value): ?float
    {
        $value = trim((string) $value);

        return $value === '' ? null : (float) $value;
    }

    private function floatOr(?string $value, float $fallback): float
    {
        $value = trim((string) $value);

        return $value === '' ? $fallback : (float) $value;
    }
}
