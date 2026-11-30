# Warehouse Open Decisions

**Status:** W0 decisions updated after W1. D7, D8 and D13 were resolved with the W1 defaults; the remaining decisions still require approval before their phases.

**W1 resolutions:**

- D7: existing companies are Retail; business-type changes are blocked once operational documents exist.
- D8: Admin/Salesman roles were reused; no Warehouse Operator role was added.
- D13: no platform-wide capability switch was added; the limitation is documented.

## D1 — Are transfers always within one Organization?

**Why it matters:** Company membership and organization membership are separate. Cross-organization transfers need a connection/authorization model and may have legal/accounting consequences.

**Options:**

1. Same organization only (recommended for W4).
2. Same organization plus explicitly connected organizations.
3. Any accessible destination company.

**Recommendation:** Same organization only in W4. Add cross-organization connections later.

**If delayed:** W4 can implement safe same-organization transfers; cross-organization transfers remain unavailable.

## D2 — How does destination product identity work?

**Why it matters:** Products are company-owned; two companies may have the same SKU but different product IDs. A transfer cannot assume one product ID is valid in both companies.

**Options:**

1. Require an explicit destination product mapping before dispatch.
2. Match by product template/SKU and auto-map.
3. Allow destination receipt to clone/create a product.

**Recommendation:** Option 1 for W4; allow an admin-assisted mapping action. Do not auto-create destination products during receipt.

**If delayed:** Transfers can be drafted but cannot dispatch until mappings exist.

## D3 — Is purchase receiving immediate or staged?

**Why it matters:** Current PurchaseService posts stock immediately, even when status is `pending`. Partial receiving cannot be represented reliably.

**Options:**

1. Keep immediate receiving (smallest W2).
2. Add staged receiving with receipt quantities/documents.
3. Use purchase status only, without quantity tracking (not recommended).

**Recommendation:** Option 1 for a simple Warehouse first; Option 2 if partial supplier receiving is a real requirement. Never use status alone.

**If delayed:** Warehouse purchasing can go live only with full immediate receipts; supplier backorders/partial deliveries remain unsupported.

## D4 — How are additional receiving costs accounted for?

**Why it matters:** Freight, labour and packaging costs affect inventory valuation and may also be cash payments. Double-posting or ignoring them distorts margin.

**Options:**

1. Add cost rows and allocate to purchase items by value/quantity/equal (recommended).
2. Include all costs directly in supplier unit costs (no separate allocation).
3. Keep additional costs as expenses only, not inventory value.

**Recommendation:** Option 1, with a separate ledger entry only when cash actually moves.

**If delayed:** Inventory valuation excludes landed costs; margin reporting is incomplete.

## D5 — How should production cost affect existing stock valuation? (resolved in W3)

**Decision:** Option 1 — apply the existing weighted-average policy at production receipt through `InventoryOperations::receiveProduction()`.

- No separate production cost layer.
- Existing uncosted stock stays uncosted.
- `last_purchase_cost` / `default_purchase_cost` are not changed by production.
- Production reversal restores the pre-production average cost and uncosted quantity, but only when no later product movement exists.

**Limitation:** Because stock has no lot identity, reversal is blocked after any later movement rather than attempting a partial lot reversal.

## D6 — What is the minimal wholesale pricing model?

**Why it matters:** The current sales engine uses `selling_units.sale_price` and manual overrides; there is no wholesale tier.

**Options:**

1. Add nullable `selling_units.wholesale_price` with fallback (recommended).
2. Use manual price overrides only.
3. Build customer-specific price lists/tiers (out of scope).

**Recommendation:** Option 1. No price lists, customer tiers or quantity breaks in the first Warehouse release.

**If delayed:** Wholesale can use manual overrides but pricing is not repeatable or reportable.

## D7 — Can a company change business type after operations exist?

**Why it matters:** Changing Retail ↔ Warehouse changes navigation, capabilities and expected workflows; existing documents may not match.

**Options:**

1. Allow only before operational data exists.
2. Allow with an explicit admin migration and capability review.
3. Never allow.

**Recommendation:** Option 1 initially; Option 2 only through a deliberate admin operation later.

**If delayed:** W1 must default existing companies to Retail and prevent accidental conversion.

## D8 — Do Warehouse operators need a new role?

**Why it matters:** Existing roles are Admin and Salesman; transfer receiving/dispatch and production may require finer separation.

**Options:**

1. Reuse Admin/Salesman plus permission overrides (recommended for W1).
2. Add a dedicated Warehouse Operator role.
3. Add fully custom roles (out of scope).

**Recommendation:** Option 1. Add a dedicated role only after real operational separation is proven.

**If delayed:** Operators can be configured through overrides; role UX is less obvious but secure.

## D9 — Are internal transfers financially neutral?

**Why it matters:** The brief says transfers must not automatically create revenue, expense, commission or cash. Legally separate companies may still require settlement.

**Options:**

1. Same-organization transfers are non-financial (recommended for W4).
2. Cross-organization transfers require transfer price/settlement.
3. All transfers create sale/purchase documents (not recommended; violates “not automatically”).

**Recommendation:** Option 1 for W4; document Option 2 as a later accounting extension.

**If delayed:** Cross-organization transfers remain disabled or non-financial, which may not satisfy legal requirements.

## D10 — How is a shortage/short-receipt closed?

**Why it matters:** A partial receipt may never reach expected quantity; the transfer cannot remain in transit forever.

**Options:**

1. Explicit short-close action with reason and permission (recommended).
2. Auto-close after a timeout.
3. Return remaining stock to source automatically.

**Recommendation:** Option 1; no automatic write-off.

**If delayed:** In-transit reporting can accumulate stale transfers.

## D11 — Do transfers need per-user notification read state?

**Why it matters:** A destination badge can be derived from open transfer status; per-user unread state needs another table.

**Options:**

1. Derive badge from open transfers; no per-user state (recommended).
2. Add `warehouse_transfer_views` per user.
3. Send email notifications.

**Recommendation:** Option 1 for W4; add read state only if users ask for it.

**If delayed:** Badge may show all open transfers, not only unseen ones.

## D12 — Should commissions apply to Warehouse wholesale sales?

**Why it matters:** Commission domain already exists but is retail-attributed by salesman/cashier.

**Options:**

1. No commission for Warehouse initially (recommended unless sales agents are used).
2. Enable commission with existing rules.
3. Add Warehouse-specific commission rules.

**Recommendation:** Option 1 until a Warehouse sales-agent workflow is defined.

**If delayed:** Warehouse sales do not accrue commission; this is safe and reversible.

## D13 — Should platform administrators be able to disable a capability globally?

**Why it matters:** Current capabilities are company-level only; platform-wide disablement is not implemented.

**Options:**

1. No platform-wide switch (recommended for W1).
2. Add global capability availability in config/database.
3. Use environment flags per deployment.

**Recommendation:** Option 1. The extension is enabled per company; platform admins can still create/update company settings through existing platform tools.

**If delayed:** Platform cannot globally disable Warehouse without changing company rows; acceptable for the first release.
