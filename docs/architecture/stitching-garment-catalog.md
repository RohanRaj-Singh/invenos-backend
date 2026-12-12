# Stitching Garment Starter Catalog

The starter catalog gives a tailoring shop popular Pakistani garments with ready-made
measurement fields, so a new company can start taking orders without building every
garment by hand. It is a starting point only: an installed template becomes an ordinary
company garment type and is fully editable afterwards.

## Structure

| Class | Responsibility |
|---|---|
| `App\Domains\Stitching\GarmentCatalog` | Pure catalog data: categories, the shared measurement dictionary and the 25 templates. No database access. |
| `App\Domains\Stitching\Services\GarmentCatalogService` | Installs templates for one company, reports installed/skipped/conflict state, and never overwrites existing records. |

The catalog is deliberately data, not workflow. Controllers and React components read
the service's output; they never hardcode garment or field names.

## Stable field codes

Each measurement has one semantic code in the shared dictionary (`MEASUREMENTS`):

- `chest`, `bust`, `waist`, `hip`, `shoulder`, `neck`, `armhole`, `sleeve_length`
- garment-specific codes such as `kameez_length`, `shirt_length`, `lehenga_length`,
  `choli_bust`, `blouse_bust`, `saree_length`, `petticoat_waist`, `inseam`, `outseam`

Rules:

1. A code always means the same measurement, so profiles and reports stay comparable.
2. Do not merge different garment components into one code. `choli_bust` is not `bust`;
   `lehenga_length` is not `kameez_length`; `blouse_length` is not `frock_length`.
3. Codes are permanent. Shops may rename a field's label, change its unit, reorder it,
   deactivate it or mark it required, but the code never changes (`StitchingMeasurementService::updateField`
   rejects code changes).
4. Add a new code to `MEASUREMENTS` before referencing it from a template; an unknown
   code fails loudly at catalog resolution.

All template fields are installed as optional (`is_required = false`) in inches. A shop
can mark fields required later from the Garment Types screen.

## Installation behaviour

Two entry points:

- `POST /stitching/garment-types/catalog/{template}` - install one template.
- `POST /stitching/garment-types/catalog` - install the complete starter catalog.

Both run inside a database transaction and are idempotent:

- A garment already installed from the catalog is identified by `catalog_key` (a
  nullable column with a per-company unique index), not by its display name.
- Re-installing reports `already_installed` and changes nothing. Customized names,
  labels, ordering and active/inactive states are never overwritten.
- If a custom garment has the same display name but no `catalog_key`, installation is
  refused with a `conflict` result. The shop resolves it by renaming or removing the
  custom garment; nothing is renamed automatically.
- Existing custom garment types are never touched.

Every installed field keeps the existing relationships (`garment_type_id`) and flows
through `StitchingMeasurementService`, so order creation, measurement profiles and
order snapshots work exactly as before.

## Customizing installed templates

Installed templates are ordinary garment types. From **Stitching → Garment Types** a
shop can:

- Rename the garment type or its fields.
- Change units and ordering.
- Deactivate fields (codes are kept for historical orders and profiles).
- Mark fields required.
- Add extra fields for shop-specific measurements.

Historical orders keep their own measurement snapshots, so later catalog or field
changes never rewrite them.

## Adding future templates

Add one entry to `TEMPLATES` in `GarmentCatalog` and, if new measurements are needed,
their codes to `MEASUREMENTS`. Then run the catalog tests. Candidate garments include
Anarkali, Maxi, Palazzo, Churidar, Gown and regional variants.

Keep the initial list focused; the catalog is a convenience, not a restriction, and
shops can always create custom garment types with the existing workflow.

## Permissions and isolation

Installation requires the existing `stitching.manage_garment_types` permission and the
`stitching.core` capability. The company always comes from the authenticated company
context; no company id is accepted from the request. Each company installs its own
copy, isolated by the `BelongsToCompany` scope and the per-company unique index.

## Tests

- `tests/Unit/Stitching/GarmentCatalogTest.php` - definitions: 25 templates, unique
  keys, valid field codes, consistent labels, at least one field each, optional fields.
- `tests/Feature/Stitching/GarmentCatalogInstallationTest.php` - installation,
  idempotency, customization preservation, name conflicts, company isolation,
  permissions, capability gating and unchanged order snapshots.
