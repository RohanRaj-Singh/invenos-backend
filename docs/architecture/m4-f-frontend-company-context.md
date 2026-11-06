# Invenos M4-F — Frontend Company Context and Stale-Data Prevention

**Status:** Implemented  
**Scope:** Read the active company from Inertia props, centralize company-scoped client storage cleanup, and reset in-memory application state when the company changes.

---

## 1. Company Context

The server remains the source of truth. `useCompanyContext()` reads the active company and organization from Inertia props:

```ts
const { company, companyId, companies, organization, isOrganizationAdmin } =
    useCompanyContext()
```

It is used by the company switcher and app layout instead of ad-hoc page-prop casts.

---

## 2. Company-Scoped Client State

`features/company/client-state.ts` owns the list of browser state that belongs to a company:

- `invenos-pos-cart`
- `invenos-pos-discount`
- `invenos-pos-customer`
- `invenos-pos-held`

`clearCompanyScopedClientState()` is called from every switch entry point:

- Header/mobile `CompanySwitcher`.
- Organization company management page switch button.

The application bootstrap also clears this state when the client boots.

---

## 3. In-Memory Store Reset

`TransactionProvider` is now mounted inside `AppLayout` with:

```tsx
<TransactionProvider key={`company-${companyId ?? 'none'}`}>
```

When the active company changes, React remounts the provider, which calls
`bootstrapApplication()` again and rebuilds the mock inventory/financial/transaction
stores. This prevents stale in-memory data from leaking across companies.

---

## 4. Validation

- `npm run build` (`tsc && vite build`) passes.
- No server-side behavior changes were required for M4-F.

---

## 5. Remaining Scope

- M4-G final cleanup/integrity was implemented alongside this phase.
