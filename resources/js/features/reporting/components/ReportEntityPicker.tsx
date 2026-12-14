import { useState } from 'react'
import { ChevronsUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PickerSheet } from '@/features/mobile'

export interface ReportEntityOption {
  id: string
  label: string
  subtitle?: string
}

interface ReportEntityPickerProps {
  /** Entity noun, e.g. "Customer" or "Product". */
  label: string
  options: ReportEntityOption[]
  selectedId?: string | null
  onSelect: (id: string) => void
}

/**
 * Shared entity selector for reports that need a contact or product id.
 * Uses the mobile PickerSheet so it works at every viewport with one search.
 */
export function ReportEntityPicker({ label, options, selectedId, onSelect }: ReportEntityPickerProps) {
  const [open, setOpen] = useState(false)
  const selected = options.find((option) => option.id === String(selectedId ?? ''))

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className="w-full justify-between gap-2 sm:w-72"
      >
        <span className="truncate">
          {selected?.label ?? `Select ${label.toLowerCase()}...`}
        </span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
      </Button>

      <PickerSheet
        open={open}
        onOpenChange={setOpen}
        title={`Select ${label.toLowerCase()}`}
        items={options}
        getKey={(option) => option.id}
        getLabel={(option) => option.label}
        getSubtitle={(option) => option.subtitle}
        selectedKey={selectedId ? String(selectedId) : null}
        onSelect={(option) => {
          onSelect(option.id)
          setOpen(false)
        }}
        searchPlaceholder={`Search ${label.toLowerCase()}...`}
        emptyMessage={`No ${label.toLowerCase()} records available.`}
      />
    </>
  )
}
