import { useState } from 'react'
import { Bell, Check } from 'lucide-react'
import { router, usePage } from '@inertiajs/react'
import { Button } from '@/components/ui/button'

interface NotificationItem {
  id: number
  title: string
  body: string
  url: string
  read: boolean
  created_at: string
}

export default function NotificationMenu() {
  const { props } = usePage<any>()
  const inbox = props.notifications ?? { unread_count: 0, items: [] }
  const [open, setOpen] = useState(false)

  const openNotification = (notification: NotificationItem) => {
    setOpen(false)

    if (notification.read) {
      router.visit(notification.url)
      return
    }

    router.post(`/notifications/${notification.id}/read`, {}, {
      preserveScroll: true,
      onSuccess: () => router.visit(notification.url),
    })
  }

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        aria-label="Notifications"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell className="size-4" />
        {inbox.unread_count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold leading-4 text-primary-foreground">
            {inbox.unread_count > 9 ? '9+' : inbox.unread_count}
          </span>
        )}
      </Button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-popover shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <span className="text-xs font-semibold">Notifications</span>
              {inbox.unread_count > 0 && (
                <button
                  type="button"
                  onClick={() => router.post('/notifications/read-all', {}, { preserveScroll: true })}
                  className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                >
                  <Check className="size-3" /> Mark all read
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto">
              {inbox.items.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">No notifications.</p>
              ) : (
                inbox.items.map((notification: NotificationItem) => (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() => openNotification(notification)}
                    className="block w-full border-b border-border/60 px-3 py-2.5 text-left last:border-0 hover:bg-muted/50"
                  >
                    <span className="flex items-start gap-2">
                      <span className={`mt-1 size-1.5 shrink-0 rounded-full ${notification.read ? 'bg-transparent' : 'bg-primary'}`} />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-medium">{notification.title}</span>
                        <span className="mt-0.5 block text-[11px] text-muted-foreground">{notification.body}</span>
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
