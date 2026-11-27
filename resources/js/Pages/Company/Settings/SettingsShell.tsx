import type { ReactNode } from 'react'
import { Link, usePage } from '@inertiajs/react'
import { ChevronRight, Settings2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/features/auth/AuthContext'
import { settingsCategory, visibleSettingsCategories } from './categories'

export default function SettingsShell({
  category,
  children,
}: {
  category: string
  children: ReactNode
}) {
  const { url } = usePage()
  const { can } = useAuth()
  const categories = visibleSettingsCategories(can)
  const current = settingsCategory(category)

  const isActive = (id: string, href: string, match: string[] = []) =>
    id === category || url === href || match.some((prefix) => url.startsWith(prefix))

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <div className="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
        <aside className="hidden lg:block">
          <nav className="sticky top-4 space-y-0.5 rounded-xl border border-border bg-card p-2">
            <Link
              href="/company/settings"
              className={cn(
                'flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors',
                url === '/company/settings' ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-muted',
              )}
            >
              <Settings2 className="size-3.5" />
              Settings overview
            </Link>
            <div className="my-1 border-t border-border" />
            {categories.map((item) => {
              const Icon = item.icon
              const active = isActive(item.id, item.href, item.match)

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors',
                    active
                      ? 'bg-primary/10 font-medium text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </aside>

        <div className="min-w-0 space-y-5">
          <div className="-mx-1 overflow-x-auto lg:hidden">
            <div className="flex min-w-max gap-1 px-1">
              <Link
                href="/company/settings"
                className={cn(
                  'rounded-lg border px-3 py-1.5 text-xs font-medium',
                  url === '/company/settings'
                    ? 'border-primary/30 bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground',
                )}
              >
                Overview
              </Link>
              {categories.map((item) => {
                const active = isActive(item.id, item.href, item.match)

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-xs font-medium',
                      active
                        ? 'border-primary/30 bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground',
                    )}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </div>
          </div>

          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Link href="/company/settings" className="hover:text-foreground">Settings</Link>
            <ChevronRight className="size-3" />
            <span className="text-foreground">{current?.label ?? 'Overview'}</span>
          </div>

          {children}
        </div>
      </div>
    </div>
  )
}
