import { cn } from '@/lib/utils'

export interface PrintProfileChoice {
  id: number
  name: string
  is_default?: boolean
  paper_label?: string
  layout_label?: string
  paper_kind?: string
}

interface ProfileSelectorProps {
  profiles: PrintProfileChoice[]
  activeProfileId: number | null
  onChange: (id: number) => void
  className?: string
}

/**
 * Compact profile picker.
 *
 * Cards while the list is short enough to scan, a select once it would crowd
 * the page, and a plain summary when there is nothing to choose. The selection
 * is a view choice: it never writes the company default.
 */
export default function ProfileSelector({ profiles, activeProfileId, onChange, className }: ProfileSelectorProps) {
  const active = profiles.find((profile) => profile.id === activeProfileId)
    ?? profiles.find((profile) => profile.is_default)
    ?? profiles[0]

  if (profiles.length === 0) {
    return (
      <div className={cn('rounded-lg border px-3 py-2.5', className)}>
        <p className="text-xs font-medium text-muted-foreground">Printing profile</p>
        <p className="mt-0.5 text-sm">Built-in default</p>
      </div>
    )
  }

  if (profiles.length === 1) {
    return (
      <div className={cn('rounded-lg border px-3 py-2.5', className)}>
        <p className="text-xs font-medium text-muted-foreground">Printing profile</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium">{active.name}</p>
          {active.is_default && <DefaultBadge />}
        </div>
        <p className="text-[11px] text-muted-foreground">{descriptor(active)}</p>
      </div>
    )
  }

  if (profiles.length > 6) {
    return (
      <label className={cn('block', className)}>
        <span className="text-xs font-medium text-muted-foreground">Printing profile</span>
        <select
          value={active?.id ?? ''}
          onChange={(event) => onChange(Number(event.target.value))}
          className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 text-sm"
        >
          {profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.name} · {descriptor(profile)}
            </option>
          ))}
        </select>
      </label>
    )
  }

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">Printing profile</p>
        <span className="text-[10px] text-muted-foreground">{profiles.length} available</span>
      </div>

      <div className="mt-1.5 flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-1 lg:overflow-visible">
        {profiles.map((profile) => {
          const selected = profile.id === active?.id

          return (
            <button
              key={profile.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(profile.id)}
              className={cn(
                'min-h-11 min-w-[10.5rem] shrink-0 rounded-lg border p-2.5 text-left transition-colors lg:min-w-0',
                selected
                  ? 'border-teal-600 bg-teal-600/5 ring-1 ring-teal-600'
                  : 'hover:bg-muted/40',
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">{profile.name}</span>
                {profile.is_default && <DefaultBadge />}
              </span>
              <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                {descriptor(profile)}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function descriptor(profile: PrintProfileChoice): string {
  return [profile.paper_label, profile.layout_label].filter(Boolean).join(' · ') || 'Saved profile'
}

function DefaultBadge() {
  return (
    <span className="shrink-0 rounded-full bg-teal-600/10 px-1.5 py-0.5 text-[9px] font-medium text-teal-700 dark:text-teal-300">
      Default
    </span>
  )
}
