import { SidebarNavigation } from '@/features/navigation/SidebarNavigation'

/**
 * Desktop/tablet sidebar container.
 *
 * Visibility is owned by AppLayout; the navigation content itself is shared
 * with the mobile Drawer.
 */
export default function Sidebar() {
  return (
    <aside
      data-slot="sidebar"
      className="flex h-full w-60 shrink-0 flex-col border-r border-border bg-sidebar lg:w-64"
    >
      <SidebarNavigation />
    </aside>
  )
}
