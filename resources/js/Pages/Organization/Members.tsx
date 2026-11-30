import { useState } from 'react'
import { router, usePage } from '@inertiajs/react'
import { Building2, Check, Shield, UserPlus, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface MemberCompany {
  id: number
  name: string
  code: string
  role: string
}

interface Member {
  id: number
  name: string
  username: string
  email: string
  role: 'owner' | 'admin' | 'member'
  status: 'active' | 'suspended' | 'revoked'
  joined_at: string | null
  suspended_at: string | null
  revoked_at: string | null
  last_login: string | null
  companies: MemberCompany[]
}

interface Option {
  value: string
  label: string
}

interface MembersProps {
  organization: { id: number; name: string; code: string }
  members: Member[]
  roles: Option[]
  statuses: Option[]
  currentUserId: number | null
  canTransferOwner: boolean
  canCreateMember: boolean
}

const roleLabel = (value: string) => {
  if (value === 'owner') return 'Owner'
  if (value === 'admin') return 'Group admin'
  if (value === 'member') return 'Team member'

  return value
}

const statusLabel = (value: string) => {
  if (value === 'active') return 'Active'
  if (value === 'suspended') return 'Paused'
  if (value === 'revoked') return 'Removed'

  return value
}

export default function OrganizationMembersPage(props: MembersProps) {
  const { props: pageProps } = usePage()
  const credentials = (pageProps as any).flash?.initial_credentials
  const [transferTo, setTransferTo] = useState('')
  const activeMembers = props.members.filter(
    (member) => member.status === 'active' && member.id !== props.currentUserId,
  )

  const transferOwner = () => {
    if (!transferTo) return
    const target = props.members.find((member) => member.id === Number(transferTo))
    if (!target) return
    if (!window.confirm(`Transfer ownership to ${target.name}? You will become a group admin.`)) return

    router.post('/organization/owner', { user_id: target.id }, {
      preserveScroll: true,
      onSuccess: () => setTransferTo(''),
    })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600/10">
            <Users className="size-5 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">People</h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Manage who can access {props.organization.name} and its businesses.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {props.members.length} {props.members.length === 1 ? 'person' : 'people'}
            </p>
          </div>
        </div>

        {props.canCreateMember && (
          <Button className="gap-2" onClick={() => router.visit('/organization/members/create')}>
            <UserPlus className="size-4" />
            Add person
          </Button>
        )}
      </div>

      {credentials && (
        <Card className="border-emerald-200 bg-emerald-50/60">
          <CardContent className="space-y-2 p-4">
            <h2 className="text-sm font-semibold text-emerald-900">Account created</h2>
            <p className="text-xs text-emerald-800">
              Share these credentials privately. The password is shown once and is not stored in plain text.
            </p>
            <div className="grid grid-cols-1 gap-2 text-xs text-emerald-900 sm:grid-cols-3">
              <span><strong>Email:</strong> {credentials.email}</span>
              <span><strong>Username:</strong> {credentials.username}</span>
              <span><strong>Password:</strong> <code className="rounded bg-white/70 px-1 py-0.5">{credentials.password}</code></span>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {props.members.map((member) => (
          <MemberCard
            key={member.id}
            member={member}
            roles={props.roles}
            statuses={props.statuses}
            isSelf={member.id === props.currentUserId}
          />
        ))}
      </div>

      {props.canTransferOwner && (
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-semibold">Transfer ownership</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              The new owner receives full authority for this business. You will remain a business admin.
            </p>
          </div>

          <Card>
            <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="mb-1.5 block text-xs font-medium">New owner</label>
                <select
                  value={transferTo}
                  onChange={(event) => setTransferTo(event.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus:border-ring"
                >
                  <option value="">Select an active person</option>
                  {activeMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} (@{member.username})
                    </option>
                  ))}
                </select>
              </div>
              <Button type="button" variant="outline" onClick={transferOwner} disabled={!transferTo} className="gap-2">
                <Shield className="size-4" />
                Transfer ownership
              </Button>
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  )
}

function MemberCard({
  member,
  roles,
  statuses,
  isSelf,
}: {
  member: Member
  roles: Option[]
  statuses: Option[]
  isSelf: boolean
}) {
  const [role, setRole] = useState(member.role)
  const [status, setStatus] = useState(member.status)
  const changed = role !== member.role || status !== member.status
  const ownerLocked = member.role === 'owner'

  const save = () => {
    router.put(`/organization/members/${member.id}`, { role, status }, { preserveScroll: true })
  }

  return (
    <Card size="sm">
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
              member.role === 'owner' ? 'bg-amber-100 text-amber-700' : 'bg-muted text-muted-foreground',
            )}>
              {member.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-sm font-medium">{member.name}</span>
                {isSelf && <Badge variant="outline" className="text-[9px]">You</Badge>}
                {member.role === 'owner' && <Shield className="size-3 text-amber-600" />}
              </div>
              <p className="truncate text-xs text-muted-foreground">@{member.username}</p>
              <p className="truncate text-xs text-muted-foreground">{member.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <select
              value={role}
              onChange={(event) => setRole(event.target.value as Member['role'])}
              disabled={isSelf || ownerLocked}
              aria-label={`Access level for ${member.name}`}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring disabled:opacity-50"
            >
              {roles.map((option) => (
                <option key={option.value} value={option.value}>{roleLabel(option.value)}</option>
              ))}
            </select>

            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as Member['status'])}
              disabled={isSelf || ownerLocked}
              aria-label={`Status for ${member.name}`}
              className="h-8 rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-ring disabled:opacity-50"
            >
              {statuses.map((option) => (
                <option key={option.value} value={option.value}>{statusLabel(option.value)}</option>
              ))}
            </select>

            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!changed || isSelf || ownerLocked}
              onClick={save}
              className="col-span-2 gap-1.5 sm:col-span-1"
            >
              <Check className="size-3.5" />
              Save
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Businesses</span>
          {member.companies.length === 0 ? (
            <span>No business access</span>
          ) : (
            member.companies.map((company) => (
              <span key={company.id} className="inline-flex items-center gap-1">
                <Building2 className="size-3" />
                {company.name}
              </span>
            ))
          )}
          {member.joined_at && (
            <span className="sm:ml-auto">
              Joined {new Date(member.joined_at).toLocaleDateString()}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
