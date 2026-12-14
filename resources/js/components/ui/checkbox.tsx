import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox'
import { Check } from 'lucide-react'

import { cn } from '@/lib/utils'

type CheckboxProps = React.ComponentProps<typeof CheckboxPrimitive.Root> & {
  /**
   * Expand the tappable region to ~44px without changing the visual size or the
   * element's layout box. Opt-in because dense desktop tables must keep their
   * exact spacing; mobile lists that use a checkbox as the primary control
   * should enable it.
   */
  expandHitArea?: boolean
}

function Checkbox({ className, expandHitArea = false, ...props }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center rounded border border-input bg-transparent transition-colors outline-none',
        'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
        'data-[checked]:border-primary data-[checked]:bg-primary data-[checked]:text-primary-foreground',
        'disabled:cursor-not-allowed disabled:opacity-50',
        // The pseudo-element extends the pointer target over the surrounding
        // padding. It is absolutely positioned, so it does not move anything and
        // clicks still resolve to this single element (no double trigger).
        // On touch-primary devices this is automatic (~44px); desktop keeps the
        // compact 16px control.
        'coarse:relative coarse:after:absolute coarse:after:-inset-3.5 coarse:after:content-[""]',
        expandHitArea && 'relative after:absolute after:-inset-3.5 after:content-[""]',
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center">
        <Check className="size-3" strokeWidth={3} />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
