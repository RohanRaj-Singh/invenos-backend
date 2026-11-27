import { Link, usePage } from '@inertiajs/react'
import { Calculator, History } from 'lucide-react'
import { cn } from '@/lib/utils'

const TABS = [
  { key: 'history', label: 'History', href: '/company/commissions', icon: History },
  { key: 'calculate', label: 'Calculate', href: '/company/commissions/calculator', icon: Calculator },
]

export default function CommissionTabs() {
  const { url } = usePage()

  const isActive = (key: string, href: string) => {
    if (key === 'history') {
      return url === '/company/commissions' || /^\/company\/commissions\/\d+$/.test(url)
    }

    return url === href || url.startsWith(`${href}/`)
  }

  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-muted/20 p-1">
      {TABS.map((tab) => {
        const Icon = tab.icon
        const active = isActive(tab.key, tab.href)

        return (
          <Link
            key={tab.key}
            href={tab.href}
            preserveScroll
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
              active
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Icon className="size-3.5" />
            {tab.label}
          </Link>
        )
      })}
    </div>
  )
}
