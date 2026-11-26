<?php

namespace App\Http\Controllers;

use App\Domains\Company\CompanyContext;
use App\Domains\Products\Services\ProductSpreadsheetService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Spreadsheet product import wizard.
 *
 * The uploaded file and the parsing state live in the session under a token, so
 * the wizard survives Inertia's page transitions without a database table.
 */
class ProductImportController extends Controller
{
    private const MAX_BYTES = 10 * 1024 * 1024;

    public function __construct(
        private readonly ProductSpreadsheetService $spreadsheets,
    ) {}

    public function index(): Response
    {
        return Inertia::render('inventory/import/Index', [
            'fields' => $this->fields(),
            'maxRows' => ProductSpreadsheetService::MAX_ROWS,
            'maxBytes' => self::MAX_BYTES,
        ]);
    }

    public function upload(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:xlsx,xls,csv'],
        ]);

        $file = $data['file'];
        $extension = strtolower($file->getClientOriginalExtension());

        if (! in_array($extension, ProductSpreadsheetService::ALLOWED_EXTENSIONS, true)) {
            throw ValidationException::withMessages([
                'file' => 'Upload an XLSX, XLS or CSV file.',
            ]);
        }

        if ($file->getSize() > self::MAX_BYTES) {
            throw ValidationException::withMessages([
                'file' => 'That file is larger than 10 MB.',
            ]);
        }

        $token = (string) Str::uuid();
        $path = $file->storeAs('product-imports', "{$token}.{$extension}", 'local');

        if ($path === false) {
            throw ValidationException::withMessages([
                'file' => 'The file could not be stored.',
            ]);
        }

        $request->session()->put("product-import.{$token}", [
            'name' => $file->getClientOriginalName(),
            'extension' => $extension,
            'path' => $path,
            'mapping' => null,
            'skip_rows' => [],
        ]);

        return redirect()->route('inventory.import.preview', ['token' => $token]);
    }

    public function preview(Request $request, string $token): Response
    {
        $state = $this->state($request, $token);
        [$headers, $rows] = $this->parse($state);

        $mapping = $state['mapping'] ?? $this->spreadsheets->detectMapping($headers);
        $organizationId = app(CompanyContext::class)->requireCompany()->organization_id;
        $validation = $this->spreadsheets->validateRows($rows, $mapping, $organizationId);

        return Inertia::render('inventory/import/Preview', [
            'token' => $token,
            'file' => ['name' => $state['name'], 'extension' => $state['extension']],
            'totals' => $validation['totals'],
            'missingRequired' => $this->spreadsheets->missingRequiredFields($mapping),
            'fields' => $this->fields(),
            'maxRows' => ProductSpreadsheetService::MAX_ROWS,
        ]);
    }

    public function mapping(Request $request, string $token): Response
    {
        $state = $this->state($request, $token);
        [$headers, $rows] = $this->parse($state);

        return Inertia::render('inventory/import/Mapping', [
            'token' => $token,
            'file' => ['name' => $state['name'], 'extension' => $state['extension']],
            'headers' => $headers,
            'mapping' => $state['mapping'] ?? $this->spreadsheets->detectMapping($headers),
            'fields' => $this->fields(),
            'rows' => array_slice($rows, 0, 3),
        ]);
    }

    public function saveMapping(Request $request, string $token): RedirectResponse
    {
        $this->state($request, $token);

        $data = $request->validate([
            'mapping' => ['required', 'array'],
        ]);

        $mapping = $this->spreadsheets->normaliseMapping($data['mapping']);

        if ($this->spreadsheets->missingRequiredFields($mapping) !== []) {
            throw ValidationException::withMessages([
                'mapping' => 'Map a column to Name and SKU before continuing.',
            ]);
        }

        $this->updateState($request, $token, ['mapping' => $mapping]);

        return redirect()->route('inventory.import.validate', ['token' => $token]);
    }

    public function validateRows(Request $request, string $token): Response
    {
        $state = $this->state($request, $token);
        [$headers, $rows] = $this->parse($state);

        $mapping = $state['mapping'] ?? $this->spreadsheets->detectMapping($headers);

        if ($this->spreadsheets->missingRequiredFields($mapping) !== []) {
            throw ValidationException::withMessages([
                'mapping' => 'Map a column to Name and SKU before continuing.',
            ]);
        }

        $organizationId = app(CompanyContext::class)->requireCompany()->organization_id;
        $validation = $this->spreadsheets->validateRows($rows, $mapping, $organizationId);

        return Inertia::render('inventory/import/Validate', [
            'token' => $token,
            'file' => ['name' => $state['name'], 'extension' => $state['extension']],
            'totals' => $validation['totals'],
            'rows' => $validation['rows'],
            'skipRows' => $state['skip_rows'] ?? [],
            'fields' => $this->fields(),
        ]);
    }

    public function confirm(Request $request, string $token): RedirectResponse
    {
        $state = $this->state($request, $token);
        [$headers, $rows] = $this->parse($state);

        $mapping = $state['mapping'] ?? $this->spreadsheets->detectMapping($headers);

        if ($this->spreadsheets->missingRequiredFields($mapping) !== []) {
            throw ValidationException::withMessages([
                'mapping' => 'Map a column to Name and SKU before importing.',
            ]);
        }

        $data = $request->validate([
            'skip_rows' => ['nullable', 'array'],
            'skip_rows.*' => ['integer'],
        ]);

        $skipRows = array_map('intval', $data['skip_rows'] ?? []);
        $this->updateState($request, $token, ['skip_rows' => $skipRows]);

        $company = app(CompanyContext::class)->requireCompany();
        $result = $this->spreadsheets->import(
            $rows,
            $mapping,
            $company->organization_id,
            $request->user(),
            $skipRows,
        );

        $this->updateState($request, $token, ['result' => $result]);

        return redirect()->route('inventory.import.result', ['token' => $token]);
    }

    public function result(Request $request, string $token): Response
    {
        $state = $this->state($request, $token);
        $result = $state['result'] ?? [
            'imported' => 0,
            'skipped' => 0,
            'failed' => 0,
            'messages' => [],
        ];

        return Inertia::render('inventory/import/Result', [
            'token' => $token,
            'file' => ['name' => $state['name'], 'extension' => $state['extension']],
            'result' => $result,
        ]);
    }

    // ── Session state ───────────────────────────────────────────────────

    private function state(Request $request, string $token): array
    {
        $state = $request->session()->get("product-import.{$token}");

        if (! is_array($state)) {
            throw ValidationException::withMessages([
                'file' => 'This import session expired. Upload the file again.',
            ]);
        }

        return $state;
    }

    private function updateState(Request $request, string $token, array $values): void
    {
        $request->session()->put(
            "product-import.{$token}",
            array_merge($this->state($request, $token), $values),
        );
    }

    /**
     * @return array{0: string[], 1: array<int, array<int, string>>}
     */
    private function parse(array $state): array
    {
        $path = storage_path('app/private/' . $state['path']);

        if (! is_file($path)) {
            throw ValidationException::withMessages([
                'file' => 'The uploaded file is no longer available. Upload it again.',
            ]);
        }

        $parsed = $this->spreadsheets->read($path, $state['extension']);

        return [$parsed['headers'], $parsed['rows']];
    }

    private function fields(): array
    {
        return collect(ProductSpreadsheetService::FIELDS)
            ->map(fn (string $label, string $value) => ['value' => $value, 'label' => $label])
            ->values()
            ->all();
    }
}
