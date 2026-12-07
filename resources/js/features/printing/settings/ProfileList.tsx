import { FileText, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import ProfileActionsMenu from './ProfileActionsMenu'
import { hiddenFieldsSummary, type Dict } from './types'

interface ProfileListProps {
  type: Dict
  profiles: Dict[]
  layouts: Dict
  paperFormats: Dict
  onNew: () => void
  onEdit: (profile: Dict) => void
  onPreview: (profile: Dict) => void
  onDuplicate: (profile: Dict) => void
  onSetDefault: (profile: Dict) => void
  onDelete: (profile: Dict) => void
}

export default function ProfileList({
  type, profiles, layouts, paperFormats, onNew, onEdit, onPreview, onDuplicate, onSetDefault, onDelete,
}: ProfileListProps) {
  return (
    <section className="rounded-xl border" aria-labelledby="profile-list-title">
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <h2 id="profile-list-title" className="font-medium">{type.label} profiles</h2>
          <p className="text-xs text-muted-foreground">
            {profiles.length} profile{profiles.length === 1 ? '' : 's'} ·{' '}
            {paperFormats[type.defaultFormat]?.label ?? type.defaultFormat} fallback
          </p>
        </div>
      </div>

      {profiles.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
          <div className="flex size-11 items-center justify-center rounded-full bg-teal-600/10">
            <FileText className="size-5 text-teal-700 dark:text-teal-300" />
          </div>
          <div>
            <p className="text-sm font-medium">No profiles for {type.label} yet</p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Printing falls back to {paperFormats[type.defaultFormat]?.label ?? type.defaultFormat} with every field shown.
            </p>
          </div>
          <Button variant="outline" className="min-h-11 sm:min-h-0" onClick={onNew}>
            Create the first profile
          </Button>
        </div>
      ) : (
        <div className="divide-y">
          {profiles.map((profile) => (
            <div key={profile.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-medium">{profile.name}</p>
                  {profile.is_default && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-600/10 px-2 py-0.5 text-[10px] font-medium text-teal-700 dark:text-teal-300">
                      <Star className="size-2.5 fill-current" /> Default
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {paperFormats[profile.paper_format]?.label ?? profile.paper_format}
                  {profile.paper_format === 'custom' && profile.custom_width_mm
                    ? ` · ${profile.custom_width_mm}${profile.custom_height_mm ? ` × ${profile.custom_height_mm}` : ''} mm`
                    : ''}
                  {' · '}
                  {layouts[profile.layout]?.label ?? profile.layout} layout
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{hiddenFieldsSummary(profile)}</p>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="min-h-11 sm:min-h-0"
                  onClick={() => onEdit(profile)}
                >
                  Edit
                </Button>
                <ProfileActionsMenu
                  isDefault={Boolean(profile.is_default)}
                  onPreview={() => onPreview(profile)}
                  onDuplicate={() => onDuplicate(profile)}
                  onSetDefault={() => onSetDefault(profile)}
                  onDelete={() => onDelete(profile)}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
