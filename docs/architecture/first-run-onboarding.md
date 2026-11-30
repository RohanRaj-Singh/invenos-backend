# First-Run Onboarding and Company Selection

## Flow

```text
Login
  ├── no accessible company / no organization  → Workspace
  ├── one accessible company                   → Company ERP
  ├── multiple accessible companies            → Workspace
  └── platform administrator                   → Workspace

Workspace
  ├── no organization and no membership  → create business (organization)
  ├── multiple accessible organizations  → choose business
  ├── organization with no company       → create first company
  └── existing companies                 → open, access, edit
```

## Rules

- A user with no organization can create one from Workspace. They become its
  owner, and the active organization session is set immediately.
- The first company created in an organization opens the Company ERP dashboard.
- Creating an additional company does **not** change the active company.
- A user without a company is never shown an empty dashboard; login sends them
  to Workspace, which explains the next action.
- A non-administrator sees only companies where they have active company
  membership. Organization administrators still see all companies they manage.
- Organization selection is available to any member with more than one
  accessible organization. Organization administration itself stays admin-only.
- Company switching still validates membership server-side and aligns the
  active organization with the selected company.
- Company cards show the user's role in that company when it applies.

## Account creation

- Public self-registration remains disabled (`routes/auth.php`).
- A clean installation has no users. `/login` redirects to `/setup` until the
  first account exists. `/setup` creates the first owner account, its business,
  and the primary platform administrator only when the form is submitted.
- There are no email invitations, invitation tokens, or invitation acceptance
  screens. Subsequent accounts are created internally by an authorized
  organization admin or company admin.
- Organization admins create a person from **People → Add person**, assign the
  organization role and one role per company, and receive a one-time generated
  password. Company admins can create an employee from **Settings → Employees**.
- Initial passwords are generated server-side, shown once, and never written to
  audit records or logs.
- Platform administrators can deactivate or reactivate an account from the
  Platform Console.

## Deferred / limitations

- The active company is session-backed. It survives normal navigation, but not
  logout/login; no new persistence column was added.
- Browser-level viewport journeys were not run in this environment. The
  responsive layout uses the existing Workspace components and shadcn/ui.
