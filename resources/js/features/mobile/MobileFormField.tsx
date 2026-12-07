import { cn } from '@/lib/utils'

interface MobileFormFieldProps {
  /** Must match the control's id so the label associates correctly. */
  htmlFor: string
  label: string
  description?: string
  error?: string
  required?: boolean
  disabled?: boolean
  children: React.ReactNode
  className?: string
}

/**
 * Consistent label / description / error wrapper for mobile forms.
 *
 * Presentation only: it does not validate, and it does not replace the existing
 * request classes or error props. Pass the same message the backend returns.
 */
export function MobileFormField({
  htmlFor,
  label,
  description,
  error,
  required,
  disabled,
  children,
  className,
}: MobileFormFieldProps) {
  const describedBy = [
    description ? `${htmlFor}-description` : null,
    error ? `${htmlFor}-error` : null,
  ].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('space-y-1.5', disabled && 'opacity-60', className)}>
      {/* A native label keeps the association implicit and needs no extra
          dependency; clicking it focuses the control by id. */}
      <label
        htmlFor={htmlFor}
        className="flex items-center gap-1 text-xs font-medium text-foreground"
      >
        {label}
        {required && (
          <span className="text-destructive" aria-hidden="true">*</span>
        )}
      </label>

      {description && (
        <p id={`${htmlFor}-description`} className="text-[11px] text-muted-foreground">
          {description}
        </p>
      )}

      {/* The caller's control keeps ownership of its own value and events. */}
      <div data-describedby={describedBy}>{children}</div>

      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="text-[11px] font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
