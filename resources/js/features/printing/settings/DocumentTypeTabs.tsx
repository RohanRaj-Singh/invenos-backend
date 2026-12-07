import { useRef } from 'react'
import { cn } from '@/lib/utils'
import type { Dict } from './types'

interface DocumentTypeTabsProps {
  types: Dict[]
  profiles: Record<string, Dict[]>
  activeType: string
  onSelect: (id: string) => boolean | void
}

/**
 * Compact document-type selector. Six tabs fit on desktop and scroll
 * horizontally on narrow screens, so the active document type is always
 * identifiable without a wall of cards.
 */
export default function DocumentTypeTabs({ types, profiles, activeType, onSelect }: DocumentTypeTabsProps) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})

  const select = (id: string) => onSelect(id) !== false

  const onKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return

    event.preventDefault()

    let nextIndex = index
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + types.length) % types.length
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % types.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = types.length - 1

    const nextType = types[nextIndex]
    if (!nextType) return

    if (select(nextType.id)) {
      requestAnimationFrame(() => refs.current[nextType.id]?.focus())
    }
  }

  return (
    <div
      role="tablist"
      aria-label="Document types"
      className="flex min-w-0 gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {types.map((type, index) => {
        const active = type.id === activeType
        const defaultProfile = ((profiles[type.id] ?? []) as Dict[]).find((profile) => profile.is_default)

        return (
          <button
            key={type.id}
            ref={(node) => { refs.current[type.id] = node }}
            type="button"
            role="tab"
            id={`doc-type-${type.id}`}
            aria-selected={active}
            aria-controls="printing-workspace"
            tabIndex={active ? 0 : -1}
            onClick={() => select(type.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'min-h-11 shrink-0 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              active
                ? 'border-teal-600 bg-teal-600/10 text-teal-800 dark:text-teal-200'
                : 'border-border bg-background text-foreground hover:bg-muted/50',
            )}
          >
            <span className="block whitespace-nowrap text-sm font-medium">{type.label}</span>
            <span className="block max-w-[11rem] truncate text-[11px] text-muted-foreground">
              {defaultProfile?.name ?? 'No default profile'}
            </span>
          </button>
        )
      })}
    </div>
  )
}
