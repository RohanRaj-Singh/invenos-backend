# Extensibility Architecture Proposal

**Status:** Recommendation only. No extension framework is implemented in this milestone.

## 1. Principles

- Stay a modular monolith.
- Core and shared domains must work without optional modules.
- Extensions reuse shared domains through public application contracts.
- Capabilities are configuration and authorization concerns, not business-type branches scattered through services.
- Keep core transactions relational and synchronous.
- Do not build a third-party plugin marketplace or a general-purpose plugin loader.

## 2. Three layers

### Layer A — Core platform

- Authentication, users, organizations, companies, memberships.
- Roles, permissions, capability registration.
- Settings, branding, notifications, audit, files, backup.
- Module/capability registration.
- No inventory, sales or warehouse rules.

### Layer B — Shared business domains

- Contacts, Products, Inventory, Purchasing, Sales, Returns, Payments, Ledger, Expenses, Commission, Reporting.
- Each owns its tables, models and write operations.
- Public application services are the only cross-domain write surface.
- Read models may query across domains for reporting.

### Layer C — Extensions

- Warehouse, manufacturing, e-commerce, fashion-specific workflows.
- Own their tables and migrations.
- Depend on shared contracts, not private services/models.
- Register routes, permissions, navigation, reports and settings through a module manifest.

## 3. Capability registry

Proposed internal registry, not a full plugin system:

```php
Capability::make('inventory.basic')
    ->label('Inventory')
    ->defaultFor('retail');
Capability::make('sales.wholesale')
    ->dependsOn('sales.core');
Capability::make('warehouse.transfers')
    ->dependsOn('inventory.basic');
```

Data model:

- Capability definition: key, label, dependencies, default profiles.
- Company capability state: enabled/disabled, stored in existing company settings or a dedicated `company_capabilities` table.
- Business profile: a named default set, not a runtime `if (type === ...)`.
- Permissions remain the authorization layer; a capability being enabled does not grant a user permission.

Evaluation order:

```text
Business profile defaults
  → company capability overrides
  → module availability
  → route/nav registration
  → user permission check
```

## 4. Module manifest and lifecycle

A minimal manifest can be a PHP class/service provider, not a dynamic plugin package:

```php
final class WarehouseModule
{
    public function key(): string { return 'warehouse'; }
    public function capabilities(): array { return ['warehouse.receiving', 'warehouse.transfers']; }
    public function permissions(): array { return ['warehouse.view', 'warehouse.receive']; }
    public function routes(): void { /* module routes */ }
    public function navigation(): array { return [...]; }
}
```

Enable/disable rules:

- Disabling hides navigation and blocks route access.
- Disabling does not delete tables or historical rows.
- Historical records remain accessible through a read-only/admin route.
- Modules cannot be enabled if dependencies are unavailable.
- Core boot must not require any optional module.

## 5. Public contracts

Only define contracts where there is a real cross-domain consumer, likely:

- `InventoryOperations`: receive, issue, return, adjust, transfer.
- `SalesOperations`: create sale, preview effects.
- `PurchaseOperations`: receive purchase, record additional cost.
- `LedgerOperations`: record cash, reverse cash, party balance.
- `ReportingQuery`: read-model query entry points for extension reports.

Do not wrap every service. Do not expose private methods. Do not create interfaces with no implementation.

## 6. Metadata and configuration

- Core transactions stay relational.
- Use typed JSON only for module/config metadata that is not queried transactionally.
- For extension data that must be queried/filtered, use extension-owned relational tables.
- Add a schema/version key for JSON settings and validate on write.
- Do not introduce EAV unless a concrete reporting/query requirement proves it necessary.
- Use `company_settings`/`organization.settings` for configuration, not for transactional records.

## 7. Events and transactions

Keep these inside one database transaction and synchronous:

- Sale + sale items.
- Inventory deduction.
- Purchase + receipt + cost.
- Return + stock + ledger + commission correction.
- Payment + ledger + balance.

Use after-commit domain events only for:

- Notifications.
- Audit fan-out.
- Dashboard cache invalidation.
- Extension-specific read-model updates.

Events must be idempotent and must not be the only record of a stock or cash movement.

## 8. Frontend registration

Introduce one typed navigation/registry module:

```ts
registerNavigation({
  key: 'warehouse.transfers',
  label: 'Transfers',
  href: '/warehouse/transfers',
  icon: 'ArrowLeftRight',
  capability: 'warehouse.transfers',
  permission: ['warehouse', 'view'],
  area: 'company',
})
```

Sidebar, mobile More menu, dashboard cards, settings and reports should consume the registry. Disabled capabilities must not leave dead links. Keep route components explicit and type-safe; do not accept arbitrary URLs from the server as React components.

## 9. Extension examples

### Warehouse

- Business profile defaults: `warehouse.receiving`, `warehouse.transfers`.
- Reuses Inventory, Purchasing, Sales, Ledger, Contacts.
- Adds stock locations/transfer states only in Warehouse-owned tables.

### E-commerce

- Reuses Sales, Inventory, Payments, Contacts.
- Adds channel/order mapping in extension tables.
- Does not modify Sales core fields for every marketplace.

### Fashion

- Reuses Products/Inventory.
- Adds sizes/colors/variants through product metadata or extension tables only when variants become first-class stock-keeping units.

## 10. What not to build yet

- No marketplace plugin SDK.
- No dynamic PHP code loading.
- No microservices.
- No generic EAV product model.
- No second permission system.
- No event-only stock/ledger writes.
