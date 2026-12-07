import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowLeft, ChevronDown } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import PaperFormatSelector from './PaperFormatSelector'
import {
  ADVANCED_SECTIONS,
  RECOMMENDED_FIELDS,
  formatsFor,
  recommendedVisibility,
  type Dict,
  type Draft,
} from './types'

type SectionId = 'basics' | 'fields' | 'messages' | 'logo'

const SECTION_TABS: { id: SectionId; label: string }[] = [
  { id: 'basics', label: 'Basics' },
  { id: 'fields', label: 'Fields' },
  { id: 'messages', label: 'Messages' },
  { id: 'logo', label: 'Logo' },
]

interface ProfileEditorProps {
  draft: Draft
  setDraft: (draft: Draft) => void
  type: Dict
  layouts: Dict
  paperFormats: Dict
  limits: Dict
  dirty: boolean
  guided: boolean
  onGuidedChange: (guided: boolean) => void
  onSave: () => void
  onDiscard: () => void
  onOpenPreview: () => void
  onBack: () => void
}

export default function ProfileEditor({
  draft, setDraft, type, layouts, paperFormats, limits, dirty, guided,
  onGuidedChange, onSave, onDiscard, onOpenPreview, onBack,
}: ProfileEditorProps) {
  const [section, setSection] = useState<SectionId>('basics')
  const [step, setStep] = useState(0)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const sectionRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch })
  const toggle = (key: string) => setDraft({ ...draft, visibility: { ...draft.visibility, [key]: !(draft.visibility[key] ?? true) } })
  const setText = (key: keyof Draft['text'], value: string) => setDraft({ ...draft, text: { ...draft.text, [key]: value } })

  const availableFormats = formatsFor(type, paperFormats)
  const availableLayouts = (type.layouts as string[]).map((id) => layouts[id]).filter(Boolean)
  const paperKind = draft.paper_format === 'custom'
    ? (draft.custom_height_mm !== '' ? 'sheet' : 'roll')
    : (paperFormats[draft.paper_format]?.kind ?? 'sheet')
  const isThermalDocument = layouts[draft.layout]?.id === 'thermal' || paperKind === 'roll'
  const layoutOptions = availableLayouts.filter((layout: Dict) =>
    paperKind === 'roll' ? layout.id === 'thermal' : layout.id !== 'thermal',
  )
  const currentLayout = availableLayouts.find((layout: Dict) => layout.id === draft.layout)
  if (currentLayout && !layoutOptions.some((layout: Dict) => layout.id === currentLayout.id)) {
    layoutOptions.unshift(currentLayout)
  }
  const paperLabel = draft.paper_format === 'custom'
    ? `Custom${draft.custom_width_mm ? ` · ${draft.custom_width_mm}${draft.custom_height_mm ? ` × ${draft.custom_height_mm}` : ''} mm` : ''}`
    : (paperFormats[draft.paper_format]?.label ?? draft.paper_format)
  const layoutLabel = layouts[draft.layout]?.label ?? draft.layout
  const shownFields = Object.values(draft.visibility).filter(Boolean).length

  const changePaper = (id: string) => {
    const kind = id === 'custom'
      ? (draft.custom_height_mm !== '' ? 'sheet' : 'roll')
      : (paperFormats[id]?.kind ?? 'sheet')
    const supported = type.layouts as string[]
    let layout = draft.layout

    if (kind === 'roll' && supported.includes('thermal')) layout = 'thermal'
    if (kind === 'sheet' && layout === 'thermal') {
      layout = supported.find((id) => id !== 'thermal') ?? layout
    }

    set({ paper_format: id, layout })
  }

  useEffect(() => {
    if (guided) setStep(0)
  }, [guided])

  const resetRecommended = () => {
    setDraft({ ...draft, visibility: recommendedVisibility() })
    toast.success('Recommended fields restored')
  }

  const goNext = () => {
    if (step === 0 && !draft.name.trim()) {
      toast.error('Give the profile a name')
      return
    }
    setStep((value) => Math.min(2, value + 1))
  }

  const onSectionKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return

    event.preventDefault()

    let nextIndex = index
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + SECTION_TABS.length) % SECTION_TABS.length
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % SECTION_TABS.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = SECTION_TABS.length - 1

    const next = SECTION_TABS[nextIndex]
    setSection(next.id)
    requestAnimationFrame(() => sectionRefs.current[next.id]?.focus())
  }

  const renderBasics = () => (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium text-muted-foreground">Profile name</span>
          <input
            value={draft.name}
            onChange={(event) => set({ name: event.target.value })}
            placeholder="e.g. Counter Receipt"
            autoComplete="off"
            aria-required="true"
            className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
          />
        </label>

        <div className="sm:col-span-2">
          <PaperFormatSelector
            formats={availableFormats}
            allFormats={paperFormats}
            value={draft.paper_format}
            onChange={changePaper}
          />
        </div>

        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Layout</span>
          <select
            value={draft.layout}
            onChange={(event) => set({ layout: event.target.value })}
            className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
          >
            {layoutOptions.map((layout: Dict) => (
              <option key={layout.id} value={layout.id}>{layout.label}</option>
            ))}
          </select>
        </label>

        <label className="flex min-h-11 items-center gap-2">
          <input
            id="is-default"
            type="checkbox"
            checked={draft.is_default}
            onChange={(event) => set({ is_default: event.target.checked })}
            className="size-4"
          />
          <span className="text-sm">Default for {type.label}</span>
        </label>

        {draft.paper_format === 'custom' && (
          <>
            <label className="block">
              <span className="text-xs font-medium text-muted-foreground">
                Width (mm, {limits.min_custom_width_mm}–{limits.max_custom_width_mm})
              </span>
              <input
                type="number"
                value={draft.custom_width_mm}
                onChange={(event) => set({ custom_width_mm: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-muted-foreground">Height (mm, blank = roll)</span>
              <input
                type="number"
                value={draft.custom_height_mm}
                onChange={(event) => set({ custom_height_mm: event.target.value })}
                className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
              />
            </label>
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Paper and layout decide how the document is printed. Fields and messages decide what appears on it.
      </p>
    </div>
  )

  const renderFields = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium">Recommended fields</p>
          <p className="text-xs text-muted-foreground">The fields most businesses print.</p>
        </div>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 sm:min-h-0"
          onClick={resetRecommended}
        >
          Reset to recommended
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {RECOMMENDED_FIELDS.map((group) => (
          <div key={group.title} className="rounded-lg border p-3">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.keys.map(([key, label]) => (
                <FieldToggle
                  key={key}
                  label={label}
                  checked={draft.visibility[key] ?? true}
                  onChange={() => toggle(key)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {isThermalDocument && (
        <p className="text-xs text-muted-foreground">Signatures are always hidden on a thermal receipt.</p>
      )}

      <div className="rounded-lg border">
        <button
          type="button"
          className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left"
          aria-expanded={advancedOpen}
          onClick={() => setAdvancedOpen((value) => !value)}
        >
          <span>
            <span className="block text-sm font-medium">Advanced fields</span>
            <span className="block text-xs text-muted-foreground">
              Contact details, line-item metadata and payment breakdowns.
            </span>
          </span>
          <ChevronDown className={cn('size-4 shrink-0 transition-transform', advancedOpen && 'rotate-180')} />
        </button>

        {advancedOpen && (
          <div className="grid gap-3 border-t p-3 sm:grid-cols-2">
            {ADVANCED_SECTIONS.map((group) => (
              <div key={group.title} className="rounded-lg border p-3">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.title}
                </p>
                <div className="space-y-0.5">
                  {group.keys.map(([key, label]) => {
                    const lockedByThermal = isThermalDocument && key === 'show_signatures'

                    return (
                      <FieldToggle
                        key={key}
                        label={label}
                        checked={lockedByThermal ? false : (draft.visibility[key] ?? true)}
                        disabled={lockedByThermal}
                        onChange={() => toggle(key)}
                      />
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  const renderMessages = () => (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Document title</span>
          <input
            value={draft.text.document_title}
            onChange={(event) => setText('document_title', event.target.value)}
            placeholder={type.label}
            className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Header message</span>
          <input
            value={draft.text.header_text}
            onChange={(event) => setText('header_text', event.target.value)}
            placeholder="e.g. Thank you for your business"
            className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Footer message</span>
          <input
            value={draft.text.footer_text}
            onChange={(event) => setText('footer_text', event.target.value)}
            placeholder="e.g. Goods once sold will not be taken back"
            className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-medium text-muted-foreground">Terms and conditions</span>
          <textarea
            value={draft.text.terms}
            onChange={(event) => setText('terms', event.target.value)}
            rows={3}
            placeholder="Printed beneath the notes when enabled"
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">
        Leave a field blank to use the business default. Messages print only when their field is enabled.
      </p>
    </div>
  )

  const renderLogo = () => (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Logo width (mm)</span>
          <input
            type="number"
            min={5}
            max={120}
            step={1}
            value={draft.branding.logo_width_mm}
            onChange={(event) => setDraft({ ...draft, branding: { ...draft.branding, logo_width_mm: event.target.value } })}
            className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Logo alignment</span>
          <select
            value={draft.branding.logo_align}
            onChange={(event) => setDraft({ ...draft, branding: { ...draft.branding, logo_align: event.target.value } })}
            className="mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm sm:min-h-0"
          >
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
        </label>
      </div>
      <p className="text-xs text-muted-foreground">
        The logo image is company-wide. This controls its size and position on this document.
      </p>
    </div>
  )

  const renderPreviewStep = () => (
    <div className="space-y-4">
      <div className="rounded-lg border p-4">
        <p className="text-sm font-medium">{draft.name || 'Untitled profile'}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {paperLabel} · {layoutLabel} layout · {draft.is_default ? 'Default' : 'Not default'}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">{shownFields} fields shown.</p>
      </div>

      <div className="rounded-lg border bg-muted/30 p-4">
        <p className="text-sm font-medium">Check the preview</p>
        <p className="mt-1 text-xs text-muted-foreground">
          The preview beside the form updates as you edit. On a phone, open it full-screen to inspect the paper.
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-3 min-h-11 sm:min-h-0 lg:hidden"
          onClick={onOpenPreview}
        >
          Open preview
        </Button>
      </div>

      <p className="text-xs text-muted-foreground">
        Creating the profile makes it available for {type.label}. You can edit it again at any time.
      </p>
    </div>
  )

  const renderSection = () => {
    if (section === 'fields') return renderFields()
    if (section === 'messages') return renderMessages()
    if (section === 'logo') return renderLogo()
    return renderBasics()
  }

  return (
    <section className="rounded-xl border" aria-labelledby="profile-editor-title">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3">
        <div className="flex min-w-0 items-start gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon-touch"
            className="-ml-2 lg:hidden"
            aria-label="Back to profiles"
            onClick={onBack}
          >
            <ArrowLeft className="size-4" />
          </Button>
          <div className="min-w-0">
            <h2 id="profile-editor-title" className="font-medium">
              {draft.id ? 'Edit profile' : `New ${type.label} profile`}
            </h2>
            <p className="text-xs text-muted-foreground">
              {type.label} · {draft.id ? 'Changes preview live' : 'Guided setup'}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {dirty && (
                <span role="status" className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                  <span className="size-1.5 rounded-full bg-amber-500" /> Unsaved changes
                </span>
              )}
              {!draft.id && (
                <button
                  type="button"
                  className="text-xs text-teal-700 underline underline-offset-2 hover:text-teal-800 dark:text-teal-300 dark:hover:text-teal-200"
                  onClick={() => {
                    onGuidedChange(!guided)
                    if (guided) setSection('basics')
                  }}
                >
                  {guided ? 'Edit all settings' : 'Use guided setup'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {guided ? (
          <>
            <ol className="mb-4 flex flex-wrap items-center gap-2 text-xs" aria-label="Profile setup steps">
              {['Basics', 'Fields', 'Preview'].map((label, index) => (
                <li
                  key={label}
                  aria-current={index === step ? 'step' : undefined}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1',
                    index === step
                      ? 'bg-teal-600/10 font-medium text-teal-800 dark:text-teal-200'
                      : index < step
                        ? 'text-teal-700 dark:text-teal-300'
                        : 'text-muted-foreground',
                  )}
                >
                  <span className="flex size-4 items-center justify-center rounded-full border border-current text-[10px]">
                    {index + 1}
                  </span>
                  {label}
                </li>
              ))}
            </ol>

            {step === 0 && renderBasics()}
            {step === 1 && renderFields()}
            {step === 2 && renderPreviewStep()}
          </>
        ) : (
          <>
            <div
              role="tablist"
              aria-label="Profile sections"
              className="mb-4 flex gap-1 overflow-x-auto rounded-lg border bg-muted/40 p-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {SECTION_TABS.map((tab, index) => {
                const active = tab.id === section

                return (
                  <button
                    key={tab.id}
                    ref={(node) => { sectionRefs.current[tab.id] = node }}
                    type="button"
                    role="tab"
                    id={`profile-section-${tab.id}`}
                    aria-selected={active}
                    aria-controls={active ? `profile-panel-${tab.id}` : undefined}
                    tabIndex={active ? 0 : -1}
                    onClick={() => setSection(tab.id)}
                    onKeyDown={(event) => onSectionKeyDown(event, index)}
                    className={cn(
                      'min-h-11 shrink-0 rounded-md px-3 text-sm font-medium transition-colors',
                      active ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>

            <div
              role="tabpanel"
              id={`profile-panel-${section}`}
              aria-labelledby={`profile-section-${section}`}
            >
              {renderSection()}
            </div>
          </>
        )}
      </div>

      <div className="sticky bottom-[calc(4rem+var(--safe-bottom))] z-10 mt-2 flex flex-col gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur sm:flex-row sm:justify-end sm:px-5 md:bottom-0">
        {guided ? (
          <>
            {step < 2 && (
              <Button
                type="button"
                variant="outline"
                className="min-h-11 sm:min-h-0 lg:hidden"
                onClick={onOpenPreview}
              >
                Preview
              </Button>
            )}
            {step > 0 && (
              <Button
                type="button"
                variant="ghost"
                className="min-h-11 sm:min-h-0"
                onClick={() => setStep((value) => Math.max(0, value - 1))}
              >
                Back
              </Button>
            )}
            <Button type="button" variant="ghost" className="min-h-11 sm:min-h-0" onClick={onDiscard}>
              Cancel
            </Button>
            {step < 2 ? (
              <Button type="button" className="min-h-11 sm:min-h-0" onClick={goNext}>
                Next
              </Button>
            ) : (
              <Button type="button" className="min-h-11 sm:min-h-0" onClick={onSave}>
                Create profile
              </Button>
            )}
          </>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 sm:min-h-0 lg:hidden"
              onClick={onOpenPreview}
            >
              Preview
            </Button>
            <Button type="button" variant="ghost" className="min-h-11 sm:min-h-0" onClick={onDiscard}>
              Cancel
            </Button>
            <Button type="button" className="min-h-11 sm:min-h-0" onClick={onSave}>
              Save profile
            </Button>
          </>
        )}
      </div>
    </section>
  )
}

function FieldToggle({
  label, checked, disabled = false, onChange,
}: {
  label: string
  checked: boolean
  disabled?: boolean
  onChange: () => void
}) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
      <span className={cn('text-muted-foreground', disabled && 'opacity-60')}>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        className="size-4"
      />
    </label>
  )
}
