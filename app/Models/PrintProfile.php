<?php

namespace App\Models;

use App\Models\Concerns\BelongsToCompany;
use Illuminate\Database\Eloquent\Model;

/**
 * A reusable print configuration for one document type.
 *
 * `config` holds the document's visibility options. Everything else — paper
 * size, layout, custom dimensions — is a column, because the renderer and the
 * PDF engine need it as a value rather than as a blob to decode.
 */
class PrintProfile extends Model
{
    use BelongsToCompany;

    protected $fillable = [
        'company_id', 'name', 'document_type', 'paper_format', 'layout',
        'custom_width_mm', 'custom_height_mm', 'config', 'defaulted_at',
    ];

    protected $casts = [
        'config' => 'array',
        'custom_width_mm' => 'float',
        'custom_height_mm' => 'float',
        'defaulted_at' => 'datetime',
    ];

    /** Whether this profile is its document type's default for the company. */
    public function getIsDefaultAttribute(): bool
    {
        return $this->defaulted_at !== null;
    }

    /** Merged, validated configuration: stored values over the type's defaults. */
    public function configFor(string $documentType): array
    {
        return \App\Domains\Printing\PrintProfileService::mergeConfig(
            $documentType,
            $this->config ?? [],
            $this->layout,
        );
    }

    public function company() { return $this->belongsTo(Company::class); }
}
