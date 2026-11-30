import { usePage, router } from '@inertiajs/react'
import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuth } from '@/features/auth/AuthContext'
import { useCompanyContext } from '@/features/company/use-company'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  moreNavigation,
  mobileNavigation,
  navigationLabel,
  visibleNavigation,
  type NavigationItem,
} from '@/features/navigation/registry'

export default function BottomNav() {
  const { url, props } = usePage()
  const page = props as any
  const { company } = useCompanyContext()
  const { can, canModule, hasCapability } = useAuth()
  const [moreOpen, setMoreOpen] = useState(false)

  if (url === '/sales/pos') return null

  const businessType = company?.business_type
  const auth = { can, canModule, hasCapability, businessType }
  const moreItems = visibleNavigation(moreNavigation, auth).filter((item) => {
    if (item.key !== 'workspace') return true
    return page.organizationAdmin === true
      || (page.companies ?? []).length > 1
      || page.auth?.user?.is_platform_admin === true
  })
  const visibleMobileNav = visibleNavigation(mobileNavigation, auth)
    .filter((item) => item.key !== 'home' || !!company)
    .filter((item) => item.key !== 'more' || moreItems.length > 0)

  const isActive = (href: string) => href === '/' ? url === '/' : url.startsWith(href)

  const renderMoreItem = (item: NavigationItem) => {
    const Icon = item.icon
    return (
      <button
        key={item.key}
        onClick={() => {
          setMoreOpen(false)
          router.visit(item.href ?? '/')
        }}
        className={cn(
          'flex flex-col items-center gap-2 py-4 rounded-xl text-sm font-medium transition-colors',
          isActive(item.href ?? '/')
            ? 'bg-primary/10 text-primary'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
        )}
      >
        <Icon className="size-6" />
        <span>{navigationLabel(item, businessType)}</span>
      </button>
    )
  }

  return (
    <>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-background border-t border-border pb-safe">
        <div className="flex items-center justify-around h-16 px-2">
          {visibleMobileNav.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href ?? '/')

            if (item.key === 'more') {
              return (
                <Sheet key={item.key} open={moreOpen} onOpenChange={setMoreOpen}>
                  <SheetTrigger>
                    <span className={cn('flex flex-col items-center justify-center gap-0.5 h-full px-3 py-1 min-w-[64px] text-[10px] font-medium transition-colors cursor-pointer', moreOpen ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                      <MoreHorizontal className="size-5" />
                      <span>More</span>
                    </span>
                  </SheetTrigger>
                  <SheetContent side="bottom" className="pb-8 rounded-t-2xl">
                    <SheetHeader className="pb-2">
                      <SheetTitle className="text-left text-base">More</SheetTitle>
                    </SheetHeader>
                    <div className="grid grid-cols-3 gap-3 px-4 pt-2">
                      {moreItems.map(renderMoreItem)}
                    </div>
                  </SheetContent>
                </Sheet>
              )
            }

            if (item.prominent) {
              return (
                <button key={item.key} onClick={() => router.visit(item.href ?? '/')} className="relative flex flex-col items-center justify-center -mt-4">
                  <div className={cn('flex items-center justify-center size-14 rounded-full shadow-lg transition-all', active ? 'bg-primary text-primary-foreground scale-110 shadow-primary/25' : 'bg-primary text-primary-foreground')}>
                    <Icon className="size-6" />
                  </div>
                  <span className={cn('text-[10px] font-medium mt-0.5', active ? 'text-foreground' : 'text-muted-foreground')}>{navigationLabel(item, businessType)}</span>
                </button>
              )
            }

            return (
              <button key={item.key} onClick={() => router.visit(item.href ?? '/')} className={cn('flex flex-col items-center justify-center gap-0.5 h-full px-3 py-1 min-w-[64px] text-[10px] font-medium transition-colors', active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                <Icon className="size-5" />
                <span>{navigationLabel(item, businessType)}</span>
              </button>
            )
          })}
        </div>
      </nav>
      {/* Reserves the nav's height (plus the home-indicator inset) so page
          content is never hidden behind the fixed bar. h-nav-safe rather than a
          fixed h-16 because border-box would otherwise absorb the inset. */}
      <div className="md:hidden h-nav-safe" />
    </>
  )
}
