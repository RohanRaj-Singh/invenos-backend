import { useState, useEffect, type ReactNode } from 'react'
import { Head } from '@inertiajs/react'
import Sidebar from './Sidebar'
import Header from './Header'
import BottomNav from './BottomNav'
import { cn } from '@/lib/utils'
import { useFlashToasts } from '@/features/shared/use-flash-toasts'
import { RouteProgress } from '@/components/RouteProgress'
import { useCompanyContext } from '@/features/company/use-company'
import { TransactionProvider } from '@/features/transactions/TransactionContext'

interface AppLayoutProps {
  children?: ReactNode
  title?: string
}

export default function AppLayout({ children, title }: AppLayoutProps) {
  const { companyId } = useCompanyContext()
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

  return (
    <>
      <Head title={title ?? 'Invenos'} />
      <RouteProgress />

      <div className="app-shell flex h-screen overflow-hidden bg-background">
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

        {/* Main area */}
        <div className="flex flex-col flex-1 min-w-0">
          <Header
            onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
            dark={dark}
            onToggleDark={() => setDark(!dark)}
          />

          <main className="app-main flex-1 overflow-y-auto">
            <TransactionProvider key={`company-${companyId ?? 'none'}`}>
              {children}
            </TransactionProvider>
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
