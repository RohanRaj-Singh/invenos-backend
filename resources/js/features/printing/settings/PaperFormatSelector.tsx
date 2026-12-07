import { useId } from 'react'
import { Check } from 'lucide-react'
import { canonicalPaperId, type Dict } from './types'

interface PaperFormatSelectorProps {
  formats: Dict[]
  /** Every registered format, including legacy aliases, for label and alias lookup. */
  allFormats: Dict
  value: string
  onChange: (id: string) => void
}

const CARD_GRID = 'grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4'

/**
 * Visual paper-size picker. The formats come from the document type's
 * registry entry, so this only changes how the existing choices look — it
 * never exposes a format the type cannot print on.
 */
export default function PaperFormatSelector({ formats, allFormats, value, onChange }: PaperFormatSelectorProps) {
  const groupName = useId()
  const selectedValue = canonicalPaperId(value, allFormats)
  const sheets = formats.filter((format) => format.kind === 'sheet')
  const rolls = formats.filter((format) => format.kind === 'roll')

  return (
    <fieldset className="min-w-0">
      <legend className="text-xs font-medium text-muted-foreground">Paper size</legend>

      <div className="mt-1.5 space-y-3">
        {sheets.length > 0 && (
          <FormatGroup
            title="Sheet paper"
            formats={sheets}
            groupName={groupName}
            value={selectedValue}
            onChange={onChange}
          />
        )}

        {rolls.length > 0 && (
          <FormatGroup
            title="Thermal rolls"
            formats={rolls}
            groupName={groupName}
            value={selectedValue}
            onChange={onChange}
          />
        )}

        <div className={CARD_GRID}>
          <FormatCard
            groupName={groupName}
            id="custom"
            label="Custom"
            hint="Your own size"
            checked={selectedValue === 'custom'}
            onChange={onChange}
          />
        </div>
      </div>
    </fieldset>
  )
}

function FormatGroup({
  title, formats, groupName, value, onChange,
}: {
  title: string
  formats: Dict[]
  groupName: string
  value: string
  onChange: (id: string) => void
}) {
  return (
    <div>
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </p>
      <div className={CARD_GRID}>
        {formats.map((format) => (
          <FormatCard
            key={format.id}
            groupName={groupName}
            id={format.id}
            label={format.label}
            hint={dimensionsFor(format)}
            format={format}
            checked={value === format.id}
            onChange={onChange}
          />
        ))}
      </div>
    </div>
  )
}

function FormatCard({
  groupName, id, label, hint, format = null, checked, onChange,
}: {
  groupName: string
  id: string
  label: string
  hint: string
  format?: Dict | null
  checked: boolean
  onChange: (id: string) => void
}) {
  return (
    <label className="relative block h-full min-w-0 cursor-pointer">
      <input
        type="radio"
        name={groupName}
        value={id}
        checked={checked}
        onChange={() => onChange(id)}
        className="peer sr-only"
      />

      <span className="flex h-full min-h-[104px] flex-col items-center gap-1 rounded-lg border bg-background p-2 text-center transition-colors hover:bg-muted/40 peer-checked:border-teal-600 peer-checked:bg-teal-600/5 peer-checked:ring-1 peer-checked:ring-teal-600 peer-focus-visible:ring-2 peer-focus-visible:ring-ring">
        <span className="flex h-14 w-full items-end justify-center" aria-hidden="true">
          <PaperIllustration format={format} />
        </span>
        <span className="w-full text-[11px] font-medium leading-tight">{label}</span>
        <span className="w-full text-[10px] leading-tight text-muted-foreground">{hint}</span>
      </span>

      <span
        aria-hidden="true"
        className="absolute right-1.5 top-1.5 hidden size-4 items-center justify-center rounded-full bg-teal-600 text-white peer-checked:flex"
      >
        <Check className="size-2.5" />
      </span>
    </label>
  )
}

function dimensionsFor(format: Dict): string {
  const width = millimetres(format.widthMm)

  if (format.kind === 'roll') return `${width} mm wide`
  return `${width} × ${millimetres(format.heightMm)} mm`
}

function millimetres(value: unknown): string {
  const number = Number(value)
  if (!Number.isFinite(number)) return ''

  return String(Math.round(number * 10) / 10)
}

function PaperIllustration({ format }: { format: Dict | null }) {
  if (!format) return <CustomIllustration />

  return format.kind === 'roll'
    ? <ThermalIllustration widthMm={Number(format.widthMm) || 80} />
    : <SheetIllustration widthMm={Number(format.widthMm) || 210} heightMm={Number(format.heightMm) || 297} />
}

/** Sheets are drawn to a common mm scale, so A5 is visibly smaller than A4. */
function SheetIllustration({ widthMm, heightMm }: { widthMm: number; heightMm: number }) {
  const scale = 0.17
  const width = Math.round(widthMm * scale * 10) / 10
  const height = Math.round(heightMm * scale * 10) / 10
  const line = (fraction: number) => (
    <line
      key={fraction}
      x1={width * 0.18}
      x2={width * 0.82}
      y1={height * fraction}
      y2={height * fraction}
      stroke="currentColor"
      strokeWidth="0.8"
      opacity="0.35"
    />
  )

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="presentation"
      aria-hidden="true"
      className="text-teal-700/80"
    >
      <rect
        x="0.6"
        y="0.6"
        width={Math.max(0, width - 1.2)}
        height={Math.max(0, height - 1.2)}
        rx="1.2"
        fill="white"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      {[0.2, 0.3, 0.4].map(line)}
    </svg>
  )
}

/** Rolls are drawn at a common mm scale with a perforated tear-off edge. */
function ThermalIllustration({ widthMm }: { widthMm: number }) {
  const scale = 0.42
  const width = Math.round(widthMm * scale * 10) / 10
  const height = 44
  const teeth = 6
  const step = width / teeth

  let path = `M0 0 H${width} V${height - 4}`
  for (let i = 0; i < teeth; i++) {
    const middle = width - (i + 0.5) * step
    const end = width - (i + 1) * step
    path += ` L${middle} ${height} L${end} ${height - 4}`
  }
  path += ' Z'

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="presentation"
      aria-hidden="true"
      className="text-teal-700/80"
    >
      <path d={path} fill="white" stroke="currentColor" strokeWidth="1.2" />
      {[0.2, 0.32, 0.44].map((fraction) => (
        <line
          key={fraction}
          x1={width * 0.2}
          x2={width * 0.8}
          y1={height * fraction}
          y2={height * fraction}
          stroke="currentColor"
          strokeWidth="0.8"
          opacity="0.35"
        />
      ))}
    </svg>
  )
}

function CustomIllustration() {
  return (
    <svg
      width="30"
      height="44"
      viewBox="0 0 30 44"
      role="presentation"
      aria-hidden="true"
      className="text-muted-foreground/70"
    >
      <rect
        x="1"
        y="1"
        width="28"
        height="42"
        rx="2"
        fill="white"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      <path
        d="M10 22h10M15 17v10"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  )
}
