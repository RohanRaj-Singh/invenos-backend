import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Building2, Check, LogOut, Plus, Search, User, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { MobileEmptyState, MobileListItem } from '@/features/mobile'
import { InlinePartyForm, type CreatedParty, type PartyRole } from '@/features/transactions/party/InlinePartyForm'

export interface PartyOption {
  id: string
  name: string
  phone: string
  /** Balance owed by the party. Positive = they owe us. */
  currentBalance: number
}

interface PartyPickerProps {
  role: PartyRole
  /** Currently selected party, or null when none is chosen. */
  value: PartyOption | null
  parties: PartyOption[]
  onChange: (party: PartyOption | null) => void
  /** Called with the created record so the caller can add it to its own list. */
  onCreated: (party: CreatedParty) => void
  /** The create affordance is hidden when the role may not create contacts. */
  canCreate?: boolean
  /** Shown when nothing is selected. */
  placeholder?: string
  /** A walk-in option is offered for sales, where an anonymous customer is allowed. */
  allowWalkIn?: boolean
  walkInLabel?: string
  /** Extra content under the trigger, e.g. a balance line. */
  footer?: ReactNode
  className?: string
  /**
   * Render the list in the flow instead of in an absolute dropdown.
   *
   * A dropdown is clipped by any scrollable container, so a surface that
   * scrolls — the mobile payment drawer — needs the list rendered inline.
   */
  inline?: boolean
}

const ICONS: Record<PartyRole, typeof User> = {
  customer: User,
  supplier: Building2,
}

/**
 * The customer / supplier picker, shared by POS and Purchase Bill.
 *
 * Both screens had their own combobox with the same search, list and
 * "create" footer, and both were easy to get wrong in the same way. One
 * implementation keeps the two transaction screens behaving identically.
 *
 * The create form opens in place, so the transaction behind it is never lost.
 */
export function PartyPicker({
  role,
  value,
  parties,
  onChange,
  onCreated,
  canCreate = false,
  placeholder,
  allowWalkIn = false,
  walkInLabel = 'Walk-in Customer',
  footer,
  className,
  inline = false,
}: PartyPickerProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [createName, setCreateName] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const Icon = ICONS[role]

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return parties
    return parties.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.phone || '').includes(q),
    )
  }, [parties, search])

  // Close on an outside click. The trigger is a real button, so keyboard users
  // get the same behaviour without a document-level key handler.
  useEffect(() => {
    if (!open) return

    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => {
    if (open) {
      // Wait a frame so the input exists before it is focused.
      requestAnimationFrame(() => searchRef.current?.focus())
    } else {
      setSearch('')
    }
  }, [open])

  const close = () => {
    setOpen(false)
    setSearch('')
  }

  const startCreate = (name: string) => {
    setCreateName(name)
    setCreateOpen(true)
    close()
  }

  const handleCreated = (party: CreatedParty) => {
    const created: PartyOption = {
      id: party.id,
      name: party.name,
      phone: party.phone,
      currentBalance: party.currentBalance,
    }
    onCreated(created)
    onChange(created)
  }

  // ── Inline mode ──
  // Used inside scrollable surfaces (the mobile payment drawer), where an
  // absolutely positioned dropdown would be clipped by the container.
  if (inline) {
    return (
      <div className={cn('space-y-2', className)}>
        {parties.length > 3 && (
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={searchRef}
              type="text"
              placeholder={`Search ${role === 'customer' ? 'customers' : 'suppliers'}…`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-lg bg-muted pl-8 pr-3 text-xs outline-none"
            />
          </div>
        )}

        <div className="max-h-44 overflow-y-auto">
          {filtered.map((party) => {
            const isSelected = value?.id === party.id
            return (
              <MobileListItem
                key={party.id}
                role="option"
                aria-selected={isSelected}
                title={party.name}
                subtitle={party.phone || undefined}
                leading={
                  <div
                    className={cn(
                      'flex size-7 shrink-0 items-center justify-center rounded-full',
                      isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    <Icon className="size-3.5" />
                  </div>
                }
                trailing={isSelected ? <Check className="size-3.5 shrink-0 text-primary" /> : undefined}
                onClick={() => onChange(party)}
                className={cn(isSelected && 'bg-primary/10 text-foreground')}
              />
            )
          })}

          {filtered.length === 0 && (
            <MobileEmptyState
              compact
              icon={<Search className="size-6" />}
              title={`No ${role === 'customer' ? 'customers' : 'suppliers'} found`}
            />
          )}
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => startCreate(search.trim())}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/5"
          >
            <Plus className="size-3.5" />
            <span className="truncate">
              {search.trim() ? `Create ${role} “${search.trim()}”` : `Create ${role}`}
            </span>
          </button>
        )}

        <InlinePartyForm
          open={createOpen}
          onOpenChange={setCreateOpen}
          role={role}
          initialName={createName}
          onCreated={handleCreated}
        />
      </div>
    )
  }

  return (
    <div className={cn('relative', className)} ref={containerRef}>
      {value ? (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-800 dark:bg-emerald-500/10">
          <Icon className="size-4 shrink-0 text-emerald-600" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{value.name}</div>
            {value.phone && (
              <div className="text-[10px] text-muted-foreground">{value.phone}</div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label="Clear selection"
            className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-red-100 hover:text-red-500"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="listbox"
          className="flex w-full items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-ring"
        >
          <Icon className="size-4 shrink-0" />
          <span className="truncate">{placeholder ?? `Select ${role}`}</span>
        </button>
      )}

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-border bg-popover shadow-lg"
        >
          {allowWalkIn && value && (
            <button
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => {
                onChange(null)
                close()
              }}
              className="flex w-full items-center gap-2 border-b border-border px-3 py-2.5 text-left transition-colors hover:bg-muted"
            >
              <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <LogOut className="size-3.5" />
              </div>
              <div>
                <div className="text-xs font-medium text-foreground">{walkInLabel}</div>
                <div className="text-[10px] text-muted-foreground">Reset to an anonymous transaction</div>
              </div>
            </button>
          )}

          <div className="p-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                ref={searchRef}
                type="text"
                placeholder={`Search ${role === 'customer' ? 'customers' : 'suppliers'}…`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') close()
                }}
                className="h-8 w-full rounded-lg bg-muted pl-8 pr-3 text-xs outline-none"
              />
            </div>
          </div>

          <div className="max-h-52 overflow-y-auto">
            {filtered.map((party) => {
              const isSelected = value?.id === party.id
              return (
                <MobileListItem
                  key={party.id}
                  role="option"
                  aria-selected={isSelected}
                  title={party.name}
                  subtitle={party.phone || undefined}
                  leading={
                    <div
                      className={cn(
                        'flex size-7 shrink-0 items-center justify-center rounded-full',
                        isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <Icon className="size-3.5" />
                    </div>
                  }
                  trailing={isSelected ? <Check className="size-3.5 shrink-0 text-primary" /> : undefined}
                  onClick={() => {
                    onChange(party)
                    close()
                  }}
                  className={cn(isSelected && 'bg-primary/10 text-foreground')}
                />
              )
            })}

            {filtered.length === 0 && (
              <MobileEmptyState
                compact
                icon={<Search className="size-6" />}
                title={`No ${role === 'customer' ? 'customers' : 'suppliers'} found`}
                description={canCreate ? `Create one from what you typed.` : undefined}
              />
            )}
          </div>

          {canCreate && (
            <div className="border-t border-border p-1">
              <button
                type="button"
                onClick={() => startCreate(search.trim())}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-primary/5"
              >
                <Plus className="size-3.5" />
                <span className="truncate">
                  {search.trim()
                    ? `Create ${role} “${search.trim()}”`
                    : `Create ${role}`}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Runtime creation. Kept inside the picker so the caller only has to
          supply the list and the selection. */}
      <InlinePartyForm
        open={createOpen}
        onOpenChange={setCreateOpen}
        role={role}
        initialName={createName}
        onCreated={handleCreated}
      />

      {footer}
    </div>
  )
}
