import { useEffect, useRef, useState } from 'react'
import { Copy, Eye, MoreHorizontal, Star, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ProfileActionsMenuProps {
  isDefault: boolean
  onPreview: () => void
  onDuplicate: () => void
  onSetDefault: () => void
  onDelete: () => void
}

export default function ProfileActionsMenu({
  isDefault, onPreview, onDuplicate, onSetDefault, onDelete,
}: ProfileActionsMenuProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const run = (action: () => void) => {
    setOpen(false)
    action()
  }

  const itemClass = 'flex min-h-11 w-full items-center gap-2 rounded-md px-2.5 text-left text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

  return (
    <div ref={root} className="relative">
      <Button
        type="button"
        variant="ghost"
        size="icon-touch"
        className="sm:size-8"
        aria-label="Profile actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MoreHorizontal className="size-4" />
      </Button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-1 w-48 rounded-lg border bg-popover p-1 shadow-lg"
        >
          <button type="button" role="menuitem" className={itemClass} onClick={() => run(onPreview)}>
            <Eye className="size-4 text-muted-foreground" /> Preview
          </button>
          <button type="button" role="menuitem" className={itemClass} onClick={() => run(onDuplicate)}>
            <Copy className="size-4 text-muted-foreground" /> Duplicate
          </button>
          {!isDefault && (
            <button type="button" role="menuitem" className={itemClass} onClick={() => run(onSetDefault)}>
              <Star className="size-4 text-muted-foreground" /> Set as default
            </button>
          )}
          <div className="my-1 h-px bg-border" />
          <button
            type="button"
            role="menuitem"
            className={`${itemClass} text-destructive hover:bg-destructive/10`}
            onClick={() => run(onDelete)}
          >
            <Trash2 className="size-4" /> Delete
          </button>
        </div>
      )}
    </div>
  )
}
