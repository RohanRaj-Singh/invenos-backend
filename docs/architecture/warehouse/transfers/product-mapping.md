# Transfer Product Mapping

Products remain company-owned. Destination mapping is explicit and happens at receipt for unresolved lines; Warehouse may optionally map a known destination product earlier.

## Mapping rules

- Destination product must belong to the destination company.
- Archived products cannot be mapped.
- Suggestions search destination company products by name/SKU.
- There is no automatic global product identity match.
- `destination_unit_factor` is the number of destination stock units per source stock unit.
- If source and destination base units match, the default factor is 1.
- If base units differ, the factor must be explicitly supplied and confirmed.

## Missing destination products

An authorized Retail user with `products.create` and `warehouse.transfers.receive` may create a destination product from the mapping dialog. The product is created through the existing `ProductService`, carries no opening stock, and is then mapped to the transfer line.

No stock is received until mapping and receipt validation succeed.
