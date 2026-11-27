# Standard Edition Clinic Removal

**Branch:** `variation/clothing-erp`  
**Scope:** Remove Clinic from the standard Invenos runtime without deleting historical Clinic data or migrations.

## 1. Dependency map

Clinic functionality was concentrated in:

### Backend

- `app/Domains/Clinic/**` — consultation DTOs and services.
- `app/Http/Controllers/ClinicController.php`
- `app/Http/Controllers/PrescriptionImageController.php`
- `app/Models/Consultation.php`
- `app/Models/Prescription.php`
- `app/Models/PrescriptionItem.php`
- `app/Models/PrescriptionImage.php`
- `app/Policies/Lifecycle/ConsultationPolicy.php`
- `app/Policies/Lifecycle/PrescriptionPolicy.php`
- `routes/web.php` — `/clinic` and `/api/prescriptions/*` routes.
- `PermissionCatalog` and `CompanyRolePermissionMap` — `clinic.view`, `clinic.manage`.
- `LifecycleServiceProvider` — Clinic lifecycle registrations.
- `RecycleBinController` — consultation/prescription recycle-bin branches.
- `ResetBusinessData`, `IsolationCheckCommand`, `OperationalOwnershipBackfill` — Clinic references.
- Clinic migrations and tables:
  - `consultations`
  - `prescriptions`
  - `prescription_items`
  - `prescription_images`

### Frontend

- `resources/js/Pages/clinic/**`
- `resources/js/data/clinic.ts`
- `AddMedicineDialog`
- Clinic navigation in Sidebar, BottomNav and Header.
- Clinic quick action/module cards in `data/dashboard.ts`.
- Clinic report/settings/search references.
- Clinic mock records and generated patient/visit/treatment/prescription data.
- Clinic capability group in `EmployeeCapabilities`.
- Clinic recycle-bin types.
- Clinic contact roles and filters (`patient`, `doctor`) in the contact editor and mock data.

## 2. Removed from the standard product

- All Clinic routes and API endpoints.
- Clinic controllers, services, DTOs, models and lifecycle policies.
- Clinic permissions from the catalog and role maps.
- Clinic navigation and quick actions.
- Clinic pages, components, hooks and mock data.
- Clinic report/settings/recycle-bin entry points.
- Clinic contact roles from the standard contact editor and role filters.
- Clinic generated demo data and clinic source labels.

## 3. Disabled or inaccessible

- `/clinic` returns **404**, not a permission page.
- `/api/prescriptions/*` returns **404**.
- `clinic.view` and `clinic.manage` are absent from the effective permission catalog.
- Clinic recycle-bin types are not listed or accepted by the standard UI/controller.
- Clinic-only lifecycle registrations are gone.

## 4. Retained as dormant infrastructure

The following are intentionally retained for data preservation and future extraction:

- Clinic migrations and database tables.
- `consultations`, `prescriptions`, `prescription_items`, `prescription_images` rows and image files.
- A contact-deletion guard that checks the dormant Clinic tables, so deleting a contact cannot cascade-delete Clinic history.
- A reset-command guard that aborts when Clinic history exists.
- Backup collection of the legacy `storage/app/prescriptions` directory under the generic `uploads` scope.
- Historical sales rows with `source = 'clinic'`; the source value remains readable but no new Clinic sales can be created.

No Clinic tables, migrations or historical data were deleted.

## 5. Shared ERP preservation

Clinic removal did not alter:

- Organization/company context.
- Authentication and memberships.
- Employees and capabilities.
- Contacts, customers and suppliers.
- Products, inventory, purchases, sales/POS, payments, expenses and returns.
- Salesman commission and financial reports.
- Backup/restore and audit utilities.
- Company scoping and permission middleware.

## 6. Future Standard/Fashion/Vertical separation

Recommended direction, not implemented here:

```text
Invenos Standard
  ERP foundation
  Sales/POS, inventory, products, purchases, payments, expenses
  Contacts, employees, permissions, commission, reports, backup

Invenos Fashion
  Standard foundation
  Clothing attributes, sizes, colors, variants
  Fashion inventory and tailoring workflows
  Fashion packaging/operations

Optional verticals
  Clinic
  Other industry modules
```

Use module registration rather than duplicating the ERP:

- Keep shared ERP domains in the core.
- Move each vertical into a module with its own routes, controllers, services, policies, migrations, permissions and frontend page directory.
- Register modules through a small manifest/service provider, not a custom plugin framework.
- Use an explicit capability such as `modules.clinic` to gate navigation, routes and settings.
- Namespace permissions by module (`clinic.view`, `clinic.manage`).
- Keep module migrations separate and opt-in during deployment.
- Make frontend navigation data-driven from registered modules.
- Keep shared infrastructure (tables, filters, uploads, permission guards, reports) in core.

For the current branch, no repository split, branch switch, merge, migration restructuring or data deletion was performed.
