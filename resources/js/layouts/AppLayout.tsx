import { useState, useEffect, type ReactNode } from 'react'
import { Head, usePage } from '@inertiajs/react'
import Sidebar from './Sidebar'
import Header from './Header'
import BottomNav from './BottomNav'
import { navigationMode } from './navigation-mode'
import { SidebarDrawer } from '@/features/navigation/SidebarDrawer'
import { cn } from '@/lib/utils'
import { useDeviceProfile } from '@/features/mobile/useDeviceProfile'
import { useFlashToasts } from '@/features/shared/use-flash-toasts'
import { RouteProgress } from '@/components/RouteProgress'
import { initialDarkMode, setDarkMode } from '@/lib/theme'

interface AppLayoutProps {
  children?: ReactNode
  title?: string
}

export default function AppLayout({ children, title }: AppLayoutProps) {
  const { component } = usePage()
  const device = useDeviceProfile()
  const mode = navigationMode(device, component)
  // Persistent sidebar visibility (desktop/large tablet) and the side Drawer
  // (phone/small tablet) are separate surfaces with separate state.
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [dark, setDark] = useState(() => initialDarkMode())

  useFlashToasts()

  /** Same trigger: collapse the persistent rail, or open the Drawer. */
  const toggleNavigation = () => {
    if (mode.sidebar) setSidebarOpen((open) => !open)
    else setDrawerOpen(true)
  }

  useEffect(() => {
    setDarkMode(dark)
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
        {mode.sidebar && sidebarOpen && (
          <div data-print="hide">
            <Sidebar />
          </div>
        )}

        {/* Main area */}
        <div
          className={cn(
            'flex flex-col flex-1 min-w-0',
            mode.bottomNav && 'pb-nav-safe print:pb-0',
            mode.safeArea && 'pb-safe print:pb-0',
          )}
        >
          <Header
            dark={dark}
            onToggleDark={() => {
              const next = !dark
              setDark(next)
              // A user choice survives navigation and reloads, including print
              // pages that do not mount this layout.
              setDarkMode(next, true)
            }}
            onToggleNavigation={toggleNavigation}
          />

          <main className="app-main flex-1 overflow-y-auto">
            {children}
          </main>
        </div>

        {/* Bottom navigation (mobile/tablet portrait) */}
        {mode.bottomNav && (
          <div data-print="hide">
            <BottomNav onOpenMore={() => setDrawerOpen(true)} />
          </div>
        )}

        {/* Full navigation Drawer for phones and small tablets. */}
        <SidebarDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
      </div>
    </>
  )
}
