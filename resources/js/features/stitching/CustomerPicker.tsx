import { useEffect, useRef, useState } from 'react'
import { router } from '@inertiajs/react'
import { Loader2, Plus, Search, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { CustomerOption } from './types'

interface CustomerPickerProps {
  value: CustomerOption | null
  onChange: (customer: CustomerOption | null) => void
  recentCustomers: CustomerOption[]
  lookupUrl: string
  createUrl: string
  error?: string
  disabled?: boolean
}

export function CustomerPicker({
  value,
  onChange,
  recentCustomers,
  lookupUrl,
  createUrl,
  error,
  disabled = false,
}: CustomerPickerProps) {
  const [search, setSearch] = useState('')
  const [results, setResults] = useState<CustomerOption[]>(recentCustomers)
  const [loading, setLoading] = useState(false)
  const timer = useRef<number | null>(null)
  const sequence = useRef(0)

  useEffect(() => {
    if (value || disabled) return

    if (timer.current) window.clearTimeout(timer.current)

    timer.current = window.setTimeout(async () => {
      const ticket = ++sequence.current
      setLoading(true)

      try {
        const response = await fetch(`${lookupUrl}?q=${encodeURIComponent(search)}`, {
          headers: { Accept: 'application/json' },
        })

        if (!response.ok) throw new Error('lookup failed')

        const payload = (await response.json()) as { customers: CustomerOption[] }

        if (ticket === sequence.current) setResults(payload.customers)
      } catch {
        if (ticket === sequence.current) setResults([])
      } finally {
        if (ticket === sequence.current) setLoading(false)
      }
    }, 250)

    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [search, value, lookupUrl, disabled])

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <UserRound className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-foreground">{value.name}</div>
            <div className="truncate text-xs text-muted-foreground">{value.phone || 'No phone'}</div>
          </div>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)} disabled={disabled}>
          Change
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search customers by name or phone…"
          className="h-10 pl-9"
          disabled={disabled}
          aria-invalid={Boolean(error)}
        />
        {loading && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>

      <div className="max-h-52 overflow-y-auto rounded-xl border border-border">
        {results.length === 0 ? (
          <div className="px-3 py-6 text-center text-sm text-muted-foreground">
            {search ? 'No customer matches this search.' : 'No customers yet.'}
          </div>
        ) : (
          results.map((customer) => (
            <button
              key={customer.id}
              type="button"
              onClick={() => onChange(customer)}
              className={cn(
                'flex w-full items-center justify-between gap-3 border-b border-border px-3 py-2.5 text-left last:border-b-0',
                'hover:bg-muted/50 transition-colors',
              )}
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-foreground">{customer.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{customer.phone || 'No phone'}</span>
              </span>
              <UserRound className="size-4 shrink-0 text-muted-foreground" />
            </button>
          ))
        )}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1.5"
        onClick={() =>
          router.visit(`${createUrl}?_redirect_url=${encodeURIComponent(window.location.pathname)}`)
        }
      >
        <Plus className="size-3.5" />
        New customer in Contacts
      </Button>

      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
