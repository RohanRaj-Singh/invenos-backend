import { Head, router, usePage } from '@inertiajs/react'
import { ArrowRight, Settings2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/features/auth/AuthContext'
import { visibleSettingsCategories } from './Settings/categories'

export default function CompanySettingsPage() {
  const { props } = usePage<any>()
  const { can } = useAuth()
  const company = props.company
  const categories = visibleSettingsCategories(can)

  return (
    <>
      <Head title="Settings" />
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Settings2 className="size-5 text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Settings</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Manage {company?.name ? `${company.name}'s` : "your company's"} preferences and configuration.
            </p>
            {company?.business_type_label && (
              <p className="mt-1 text-[11px] text-muted-foreground">
                Business type: <span className="font-medium text-foreground">{company.business_type_label}</span>
              </p>
            )}
          </div>
        </div>

        {categories.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No settings are available for your access level.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {categories.map((category) => {
              const Icon = category.icon

              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => router.visit(category.href)}
                  className="group w-full text-left"
                >
                  <Card className="h-full transition-colors hover:border-ring hover:shadow-sm">
                    <CardContent className="flex items-start gap-3 p-4">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary">
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold">{category.label}</span>
                          <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">{category.description}</span>
                        <span className="mt-2 block text-[11px] text-muted-foreground/80">
                          {category.sections.length} {category.sections.length === 1 ? 'section' : 'sections'}
                          {' · '}
                          {category.sections.join(' · ')}
                        </span>
                      </span>
                    </CardContent>
                  </Card>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}
