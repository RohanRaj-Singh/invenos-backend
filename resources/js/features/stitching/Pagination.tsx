import { router } from '@inertiajs/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PaginationMeta } from './types'

interface PaginationProps {
  meta: PaginationMeta
  url: string
  query: Record<string, unknown>
  label?: string
}

export function Pagination({ meta, url, query, label = 'records' }: PaginationProps) {
  if (!meta || meta.last_page <= 1) return null

  const cleanQuery = Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== '' && value !== null && value !== undefined),
  )

  const go = (page: number) =>
    router.get(url, { ...cleanQuery, page }, { preserveState: true, preserveScroll: true, replace: true })

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-xs text-muted-foreground">
        {meta.from ?? 0}–{meta.to ?? 0} of {meta.total} {label}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={meta.current_page <= 1} onClick={() => go(meta.current_page - 1)}>
          <ChevronLeft className="size-3.5" />
          Prev
        </Button>
        <span className="px-1 text-xs text-muted-foreground">
          Page {meta.current_page} / {meta.last_page}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={meta.current_page >= meta.last_page}
          onClick={() => go(meta.current_page + 1)}
        >
          Next
          <ChevronRight className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}
