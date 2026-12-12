<?php

namespace App\Domains\Stitching\Services;

use App\Models\Company;
use App\Models\Contact;
use App\Models\StitchingGarmentType;
use App\Models\StitchingMeasurementField;
use App\Models\StitchingMeasurementProfile;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Measurement schema, profile storage and order snapshots.
 *
 * A measurement field's `code` is its stable identity: labels and units may
 * change and fields may be deactivated, but a code is never renamed. Saved
 * profiles store values keyed by code; an order stores a full snapshot
 * (label, unit and value) so later definition changes never rewrite history.
 */
class StitchingMeasurementService
{
    /** @return Collection<int, StitchingMeasurementField> */
    public function fields(StitchingGarmentType $type, bool $activeOnly = true): Collection
    {
        return StitchingMeasurementField::query()
            ->where('garment_type_id', $type->id)
            ->when($activeOnly, fn ($query) => $query->where('is_active', true))
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();
    }

    public function activeGarmentType(int $garmentTypeId): StitchingGarmentType
    {
        $type = StitchingGarmentType::query()
            ->where('is_active', true)
            ->find($garmentTypeId);

        if ($type === null) {
            throw ValidationException::withMessages([
                'garment_type_id' => 'The selected garment type is not available for this company.',
            ]);
        }

        return $type;
    }

    public function createGarmentType(Company $company, array $attributes): StitchingGarmentType
    {
        return StitchingGarmentType::create([
            'company_id' => $company->id,
            'name' => trim((string) $attributes['name']),
            'code' => isset($attributes['code']) && trim((string) $attributes['code']) !== ''
                ? strtolower(trim((string) $attributes['code']))
                : null,
            'catalog_key' => $attributes['catalog_key'] ?? null,
            'description' => $attributes['description'] ?? null,
            'is_active' => (bool) ($attributes['is_active'] ?? true),
            'sort_order' => (int) ($attributes['sort_order'] ?? 0),
        ]);
    }

    public function updateGarmentType(StitchingGarmentType $type, array $attributes): StitchingGarmentType
    {
        if (array_key_exists('name', $attributes)) {
            $attributes['name'] = trim((string) $attributes['name']);
        }

        if (array_key_exists('code', $attributes)) {
            $code = trim((string) $attributes['code']);
            $attributes['code'] = $code !== '' ? strtolower($code) : null;
        }

        $type->fill(array_intersect_key($attributes, array_flip([
            'name', 'code', 'description', 'is_active', 'sort_order',
        ])));

        $type->save();

        return $type;
    }

    public function createField(StitchingGarmentType $type, array $attributes): StitchingMeasurementField
    {
        $code = $this->normaliseCode((string) ($attributes['code'] ?? ''));

        if ($code === '') {
            throw ValidationException::withMessages(['code' => 'A measurement code is required.']);
        }

        if (! preg_match('/^[a-z0-9_]+$/', $code)) {
            throw ValidationException::withMessages(['code' => 'A measurement code may contain lowercase letters, numbers and underscores only.']);
        }

        if ($type->measurementFields()->where('code', $code)->exists()) {
            throw ValidationException::withMessages(['code' => 'This measurement code already exists for the garment type.']);
        }

        return $type->measurementFields()->create([
            'code' => $code,
            'label' => trim((string) $attributes['label']),
            'unit' => $this->validateUnit($attributes['unit'] ?? 'in'),
            'help_text' => isset($attributes['help_text']) && trim((string) $attributes['help_text']) !== ''
                ? trim((string) $attributes['help_text'])
                : null,
            'sort_order' => (int) ($attributes['sort_order'] ?? 0),
            'is_required' => (bool) ($attributes['is_required'] ?? false),
            'is_active' => (bool) ($attributes['is_active'] ?? true),
        ]);
    }

    public function updateField(StitchingMeasurementField $field, array $attributes): StitchingMeasurementField
    {
        if (array_key_exists('code', $attributes)
            && $this->normaliseCode((string) $attributes['code']) !== $field->code) {
            throw ValidationException::withMessages([
                'code' => 'Measurement field codes are stable and cannot be changed.',
            ]);
        }

        $field->fill(array_intersect_key($attributes, array_flip([
            'label', 'unit', 'help_text', 'sort_order', 'is_required', 'is_active',
        ])));

        if (array_key_exists('unit', $attributes)) {
            $field->unit = $this->validateUnit($attributes['unit']);
        }

        $field->save();

        return $field;
    }

    /**
     * The field schema a garment type currently offers to the UI.
     *
     * @return array<int, array{id: int, code: string, label: string, unit: string, is_required: bool, sort_order: int}>
     */
    public function schemaFor(StitchingGarmentType $type): array
    {
        return $this->fields($type)
            ->map(fn (StitchingMeasurementField $field) => [
                'id' => $field->id,
                'code' => $field->code,
                'label' => $field->label,
                'unit' => $field->unit,
                'help_text' => $field->help_text,
                'is_required' => $field->is_required,
                'sort_order' => $field->sort_order,
            ])
            ->values()
            ->all();
    }

    /**
     * Active garment types and their active fields, as the order form needs them.
     *
     * @return array<int, array{id: int, name: string, fields: array<int, array<string, mixed>>}>
     */
    public function catalog(): array
    {
        return StitchingGarmentType::query()
            ->where('is_active', true)
            ->with(['measurementFields' => fn ($query) => $query->where('is_active', true)])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (StitchingGarmentType $type) => [
                'id' => $type->id,
                'name' => $type->name,
                'fields' => $type->measurementFields->map(fn (StitchingMeasurementField $field) => [
                    'id' => $field->id,
                    'code' => $field->code,
                    'label' => $field->label,
                    'unit' => $field->unit,
                    'help_text' => $field->help_text,
                    'is_required' => $field->is_required,
                    'sort_order' => $field->sort_order,
                ])->values()->all(),
            ])
            ->all();
    }

    /**
     * Every garment type with all of its fields (active and inactive), for the
     * configuration screen. Inactive fields are shown so they can be reactivated.
     *
     * @return array<int, array<string, mixed>>
     */
    public function managementList(): array
    {
        return StitchingGarmentType::query()
            ->with('measurementFields')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(fn (StitchingGarmentType $type) => [
                'id' => $type->id,
                'name' => $type->name,
                'code' => $type->code,
                'catalog_key' => $type->catalog_key,
                'description' => $type->description,
                'is_active' => $type->is_active,
                'sort_order' => $type->sort_order,
                'fields' => $type->measurementFields->map(fn (StitchingMeasurementField $field) => [
                    'id' => $field->id,
                    'code' => $field->code,
                    'label' => $field->label,
                    'unit' => $field->unit,
                    'help_text' => $field->help_text,
                    'sort_order' => $field->sort_order,
                    'is_required' => $field->is_required,
                    'is_active' => $field->is_active,
                ])->values()->all(),
            ])
            ->all();
    }

    public function saveCustomerProfile(
        Company $company,
        Contact $contact,
        int $garmentTypeId,
        string $name,
        string $unit,
        array $values,
        ?string $notes = null,
        ?string $createdBy = null,
    ): StitchingMeasurementProfile {
        $this->assertContactBelongsToCompany($company, $contact);
        $type = $this->activeGarmentType($garmentTypeId);

        return StitchingMeasurementProfile::create([
            'company_id' => $company->id,
            'contact_id' => $contact->id,
            'garment_type_id' => $type->id,
            'name' => trim($name),
            'unit' => $this->validateUnit($unit),
            'measurements' => $this->validateProfileValues($type, $values),
            'notes' => $notes,
            'created_by' => $createdBy,
        ]);
    }

    public function updateCustomerProfile(
        StitchingMeasurementProfile $profile,
        string $name,
        string $unit,
        array $values,
        ?string $notes = null,
    ): StitchingMeasurementProfile {
        $type = $profile->garmentType()->firstOrFail();

        $profile->fill([
            'name' => trim($name),
            'unit' => $this->validateUnit($unit),
            'measurements' => $this->validateProfileValues($type, $values),
            'notes' => $notes,
        ])->save();

        return $profile;
    }

    /**
     * Explicitly copy the latest order measurements back onto a saved profile.
     *
     * Only fields that are still active are touched; a value stored for a
     * deactivated field is left alone rather than silently resurrected.
     */
    public function updateProfileFromSnapshot(
        StitchingMeasurementProfile $profile,
        array $snapshot,
    ): StitchingMeasurementProfile {
        $type = $profile->garmentType()->firstOrFail();
        $fields = $this->fields($type)->keyBy('code');
        $values = $profile->measurements ?? [];

        foreach ($snapshot as $row) {
            $code = (string) ($row['code'] ?? '');

            if (! $fields->has($code) || ! array_key_exists('value', $row)) {
                continue;
            }

            $values[$code] = $this->normaliseValue($row['value'], $fields[$code]->label);
        }

        $profile->measurements = $this->validateProfileValues($type, $values);
        $profile->save();

        return $profile;
    }

    /**
     * Profiles referenced by an order are kept: the order snapshot would
     * survive a delete, but the customer would lose the profile they may
     * still want. Unused profiles delete cleanly.
     */
    public function deleteCustomerProfile(StitchingMeasurementProfile $profile): void
    {
        if ($profile->orderItems()->exists()) {
            throw ValidationException::withMessages([
                'profile' => 'This profile is used by a stitching order and cannot be deleted.',
            ]);
        }

        $profile->delete();
    }

    /**
     * Prefill values for an order item from a saved profile.
     *
     * @return array<int, array{field_id: int, code: string, label: string, unit: string, value: string}>
     */
    public function prefillFromProfile(
        StitchingGarmentType $type,
        StitchingMeasurementProfile $profile,
    ): array {
        if ((int) $profile->garment_type_id !== (int) $type->id) {
            throw ValidationException::withMessages([
                'measurement_profile_id' => 'The measurement profile belongs to a different garment type.',
            ]);
        }

        $values = $profile->measurements ?? [];
        $snapshot = [];

        foreach ($this->fields($type) as $field) {
            if (! array_key_exists($field->code, $values)) {
                continue;
            }

            $snapshot[] = [
                'field_id' => $field->id,
                'code' => $field->code,
                'label' => $field->label,
                'unit' => $field->unit,
                'value' => (string) $values[$field->code],
            ];
        }

        return $snapshot;
    }

    /**
     * An immutable order snapshot from submitted field values.
     *
     * @param  array<int, array{field_id?: mixed, value?: mixed}>  $input
     * @return array<int, array{field_id: int, code: string, label: string, unit: string, value: string}>
     */
    public function snapshot(StitchingGarmentType $type, array $input): array
    {
        $fields = $this->fields($type)->keyBy('id');
        $values = [];

        foreach ($input as $row) {
            $fieldId = (int) ($row['field_id'] ?? 0);

            if (! $fields->has($fieldId)) {
                throw ValidationException::withMessages([
                    'measurements' => 'A measurement does not belong to the selected garment type.',
                ]);
            }

            if (array_key_exists($fieldId, $values)) {
                throw ValidationException::withMessages([
                    'measurements' => 'The same measurement field was submitted twice.',
                ]);
            }

            $value = $row['value'] ?? null;

            if ($value === null || $value === '') {
                if ($fields[$fieldId]->is_required) {
                    throw ValidationException::withMessages([
                        'measurements' => "The {$fields[$fieldId]->label} measurement is required.",
                    ]);
                }

                continue;
            }

            $values[$fieldId] = $this->normaliseValue($value, $fields[$fieldId]->label);
        }

        foreach ($fields as $field) {
            if ($field->is_required && ! array_key_exists($field->id, $values)) {
                throw ValidationException::withMessages([
                    'measurements' => "The {$field->label} measurement is required.",
                ]);
            }
        }

        $snapshot = [];

        foreach ($fields as $field) {
            if (! array_key_exists($field->id, $values)) {
                continue;
            }

            $snapshot[] = [
                'field_id' => $field->id,
                'code' => $field->code,
                'label' => $field->label,
                'unit' => $field->unit,
                'value' => $values[$field->id],
            ];
        }

        return $snapshot;
    }

    /**
     * @param  array<string, mixed>  $values  Keyed by stable field code.
     * @return array<string, string>
     */
    public function validateProfileValues(StitchingGarmentType $type, array $values): array
    {
        $fields = $this->fields($type)->keyBy('code');
        $clean = [];

        foreach ($values as $code => $value) {
            if (! $fields->has($code)) {
                throw ValidationException::withMessages([
                    'measurements' => "Unknown measurement field '{$code}'.",
                ]);
            }

            if ($value === null || $value === '') {
                continue;
            }

            $clean[$code] = $this->normaliseValue($value, $fields[$code]->label);
        }

        foreach ($fields as $field) {
            if ($field->is_required && ! array_key_exists($field->code, $clean)) {
                throw ValidationException::withMessages([
                    'measurements' => "The {$field->label} measurement is required.",
                ]);
            }
        }

        return $clean;
    }

    public function normaliseValue(mixed $value, string $label = 'Measurement'): string
    {
        if (! is_numeric($value)) {
            throw ValidationException::withMessages([
                'measurements' => "The {$label} measurement must be a number.",
            ]);
        }

        $number = (float) $value;
        $max = (float) config('stitching.limits.max_measurement_value', 9999);

        if ($number < 0 || $number > $max) {
            throw ValidationException::withMessages([
                'measurements' => "The {$label} measurement must be between 0 and {$max}.",
            ]);
        }

        $formatted = rtrim(rtrim(number_format($number, 2, '.', ''), '0'), '.');

        return $formatted === '' || $formatted === '-' ? '0' : $formatted;
    }

    public function validateUnit(mixed $unit): string
    {
        $unit = (string) $unit;

        if (! in_array($unit, config('stitching.measurement_units', []), true)) {
            throw ValidationException::withMessages([
                'unit' => 'Unknown measurement unit.',
            ]);
        }

        return $unit;
    }

    private function assertContactBelongsToCompany(Company $company, Contact $contact): void
    {
        if ((int) $contact->company_id !== (int) $company->id) {
            throw ValidationException::withMessages([
                'contact_id' => 'The customer does not belong to the active company.',
            ]);
        }
    }

    private function normaliseCode(string $code): string
    {
        return strtolower(trim($code));
    }
}
