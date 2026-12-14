import { router, usePage } from '@inertiajs/react'
import { MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/features/auth/AuthContext'
import { useCompanyContext } from '@/features/company/use-company'
import { navigationLabel } from '@/features/navigation/registry'
import { activeNavigationKey, primaryMobileNavigation } from '@/features/navigation/mobile-navigation'

interface BottomNavProps {
  /** Opens the shared full-navigation Drawer. */
  onOpenMore: () => void
}

/**
 * Mobile bottom navigation.
 *
 * Visibility is owned by AppLayout (`navigationMode`), so this component has
 * no responsive hiding of its own. It presents permitted primary shortcuts
 * plus More, which opens the full sidebar navigation Drawer.
 */
export default function BottomNav({ onOpenMore }: BottomNavProps) {
  const { url } = usePage()
  const { company } = useCompanyContext()
  const { can, canModule, hasCapability } = useAuth()

  const businessType = company?.business_type
  const items = primaryMobileNavigation({ can, canModule, hasCapability, businessType })
  const activeKey = activeNavigationKey(items, url)
  const moreActive = activeKey === null

  return (
    <nav
      aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background pb-safe"
      >
        <div className="flex h-16 items-center justify-around px-2">
          {items.map((item) => {
            const Icon = item.icon
            const active = item.key === activeKey
            const label = navigationLabel(item, businessType)

            if (item.prominent) {
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => router.visit(item.href ?? '/')}
                  aria-current={active ? 'page' : undefined}
                  className="relative -mt-4 flex flex-col items-center justify-center"
                >
                  <div
                    className={cn(
                      'flex size-14 items-center justify-center rounded-full shadow-lg transition-all',
                      active
                        ? 'scale-110 bg-primary text-primary-foreground shadow-primary/25'
                        : 'bg-primary text-primary-foreground',
                    )}
                  >
                    <Icon className="size-6" />
                  </div>
                  <span className={cn('mt-0.5 text-[10px] font-medium', active ? 'text-foreground' : 'text-muted-foreground')}>
                    {label}
                  </span>
                </button>
              )
            }

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => router.visit(item.href ?? '/')}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-full min-w-[64px] flex-col items-center justify-center gap-0.5 px-3 py-1 text-[10px] font-medium transition-colors',
                  active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="size-5" />
                <span>{label}</span>
              </button>
            )
          })}

          <button
            type="button"
            onClick={onOpenMore}
            aria-haspopup="dialog"
            aria-current={moreActive ? 'page' : undefined}
            className={cn(
              'flex h-full min-w-[64px] flex-col items-center justify-center gap-0.5 px-3 py-1 text-[10px] font-medium transition-colors',
              moreActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <MoreHorizontal className="size-5" />
            <span>More</span>
          </button>
        </div>
      </nav>
  )
}
