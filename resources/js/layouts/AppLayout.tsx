import { useState, useEffect, type ReactNode } from 'react'
import { Head, usePage } from '@inertiajs/react'
import Sidebar from './Sidebar'
import Header from './Header'
import BottomNav, { hidesBottomNav } from './BottomNav'
import { cn } from '@/lib/utils'
import { useFlashToasts } from '@/features/shared/use-flash-toasts'
import { RouteProgress } from '@/components/RouteProgress'
interface AppLayoutProps {
  children?: ReactNode
  title?: string
}

export default function AppLayout({ children, title }: AppLayoutProps) {
  const { url } = usePage()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [dark, setDark] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches
    }
    return false
  })

  useFlashToasts()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  // One central keyboard-inset strategy for the whole app.
  //
  // On mobile the on-screen keyboard shrinks the *visual* viewport without
  // changing the layout viewport, so 100vh/dvh never account for it. We publish
  // the difference as --kb-inset so fixed bottom surfaces can lift themselves
  // above the keyboard. Desktop and browsers without visualViewport report 0.
  useEffect(() => {
    const vv = window.visualViewport
    const root = document.documentElement

    if (!vv) {
      root.style.setProperty('--kb-inset', '0px')
      return
    }

    let frame = 0

    const update = () => {
      // Only the difference beyond a small threshold is a keyboard. Scroll and
      // pinch zoom also change the visual viewport, so compare against the
      // layout viewport's own height rather than the screen.
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)

      // Ignore sub-pixel noise and tiny toolbar shifts.
      root.style.setProperty('--kb-inset', inset > 80 ? `${Math.round(inset)}px` : '0px')
    }

    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }

    update()
    vv.addEventListener('resize', schedule)
    vv.addEventListener('scroll', schedule)

    return () => {
      cancelAnimationFrame(frame)
      vv.removeEventListener('resize', schedule)
      vv.removeEventListener('scroll', schedule)
      root.style.setProperty('--kb-inset', '0px')
    }
  }, [])

  return (
    <>
      <Head title={title ?? 'Invenos'} />
      <RouteProgress />

      <div className="app-shell flex overflow-hidden bg-background">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div
            data-print="hide"
            className="fixed inset-0 z-40 bg-black/30 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Mobile sidebar drawer */}
        <div
          data-print="hide"
          className={cn(
            'fixed inset-y-0 left-0 z-50 w-64 flex flex-col bg-background border-r border-border transform transition-transform duration-200 ease-in-out md:hidden',
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          )}
        >
          <Sidebar mobile onClose={() => setSidebarOpen(false)} />
        </div>

        {/* Desktop sidebar */}
        <div className="hidden md:block" data-print="hide">
          <Sidebar />
        </div>

        {/* Main area. On mobile the BottomNav is a fixed overlay, so the
            scroll area itself is shortened by the nav's height (plus the home
            indicator inset) instead of leaving page content underneath it. */}
        <div className={cn(
          'flex flex-col flex-1 min-w-0',
          !hidesBottomNav(url) && 'pb-nav-safe md:pb-0 print:pb-0'
        )}>
          <Header
            onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
            dark={dark}
            onToggleDark={() => setDark(!dark)}
          />

          <main className="app-main flex-1 overflow-y-auto">
            {children}
          </main>
        </div>

        {/* Bottom navigation (mobile only) */}
        <div data-print="hide">
          <BottomNav />
        </div>
      </div>
    </>
  )
}
