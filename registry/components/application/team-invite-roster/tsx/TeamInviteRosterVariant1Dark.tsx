import { useRef, useState } from 'react'
import type { ClipboardEvent, KeyboardEvent } from 'react'

export type TeamRole = 'Viewer' | 'Editor' | 'Admin'
export type TeamMemberStatus = 'Active' | 'Invited' | 'Deactivated'

export type TeamMember = {
  id: string
  name: string
  email: string
  role: TeamRole
  status: TeamMemberStatus
  lastActive: string
}

export type TeamInviteRosterVariant1DarkProps = {
  members?: TeamMember[]
  seatLimit?: number
  defaultInviteRole?: TeamRole
  onInvite?: (emails: string[], role: TeamRole) => void
  onRoleChange?: (member: TeamMember, role: TeamRole) => void
  onRemove?: (member: TeamMember) => void
  className?: string
}

type Chip = { email: string; valid: boolean }

const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i
const DOT: Record<TeamMemberStatus, string> = { Active: 'bg-green-500', Invited: 'bg-amber-500', Deactivated: 'bg-gray-400' }

const defaultMembers: TeamMember[] = [
  { id: 'm1', name: 'Priya Raman (you)', email: 'priya@northwind.dev', role: 'Admin', status: 'Active', lastActive: 'Now' },
  { id: 'm2', name: 'Marcus Bell', email: 'marcus.bell@northwind.dev', role: 'Admin', status: 'Active', lastActive: '12 min ago' },
  { id: 'm3', name: 'Elena Sokolova', email: 'elena@northwind.dev', role: 'Editor', status: 'Active', lastActive: '1 hr ago' },
  { id: 'm4', name: 'Jonah Whitaker', email: 'jonah.w@northwind.dev', role: 'Editor', status: 'Active', lastActive: 'Yesterday' },
  { id: 'm5', name: 'Aiko Tanaka', email: 'aiko@northwind.dev', role: 'Viewer', status: 'Invited', lastActive: 'Sent Dec 21' },
  { id: 'm6', name: 'Daniel Ortiz', email: 'd.ortiz@northwind.dev', role: 'Viewer', status: 'Deactivated', lastActive: 'Nov 30' },
]

function initials(name: string) {
  return name
    .replace(/\(.*\)/, '')
    .trim()
    .split(/[\s.@]+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

function nameFromEmail(email: string) {
  return email
    .split('@')[0]
    .replace(/[._]/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

/**
 * Copy-and-own Tailwind component. Invite bar with validated email chips and a role picker,
 * above a searchable roster whose inline role select saves immediately.
 */
export function TeamInviteRosterVariant1Dark({
  members: initialMembers = defaultMembers,
  seatLimit = 10,
  defaultInviteRole = 'Editor',
  onInvite,
  onRoleChange,
  onRemove,
  className,
}: TeamInviteRosterVariant1DarkProps) {
  const [members, setMembers] = useState<TeamMember[]>(initialMembers)
  const [chips, setChips] = useState<Chip[]>([
    { email: 'maya.okafor@northwind.dev', valid: true },
    { email: 'lucas@northwind', valid: false },
  ])
  const [draft, setDraft] = useState('')
  const [inviteRole, setInviteRole] = useState<TeamRole>(defaultInviteRole)
  const [query, setQuery] = useState('')
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [freshIds, setFreshIds] = useState<string[]>([])
  const [announcement, setAnnouncement] = useState('')
  const draftRef = useRef<HTMLInputElement>(null)
  const savedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const addChips = (raw: string) => {
    const next = raw
      .split(/[,;\s]+/)
      .map((text) => text.trim())
      .filter(Boolean)
      .map((email) => ({ email, valid: EMAIL.test(email) }))
    if (next.length) setChips((current) => [...current, ...next])
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      addChips(draft)
      setDraft('')
    }
    if (event.key === 'Backspace' && !draft) setChips((current) => current.slice(0, -1))
  }

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault()
    addChips(event.clipboardData.getData('text'))
  }

  const validCount = chips.filter((chip) => chip.valid).length
  const invalidCount = chips.length - validCount

  const sendInvites = () => {
    const emails = chips.filter((chip) => chip.valid).map((chip) => chip.email)
    const invited = emails.map((email, index) => ({
      id: `inv-${Date.now()}-${index}`,
      name: nameFromEmail(email),
      email,
      role: inviteRole,
      status: 'Invited' as const,
      lastActive: 'Just now',
    }))
    setMembers((current) => [...invited, ...current])
    setChips((current) => current.filter((chip) => !chip.valid))
    setFreshIds(invited.map((member) => member.id))
    setTimeout(() => setFreshIds([]), 900)
    setAnnouncement(`${emails.length} ${emails.length > 1 ? 'invites' : 'invite'} sent as ${inviteRole}.`)
    onInvite?.(emails, inviteRole)
  }

  const changeRole = (member: TeamMember, role: TeamRole) => {
    setMembers((current) => current.map((m) => (m.id === member.id ? { ...m, role } : m)))
    setSavedId(member.id)
    clearTimeout(savedTimer.current)
    savedTimer.current = setTimeout(() => setSavedId(null), 1400)
    setAnnouncement(`${member.name} is now ${role}.`)
    onRoleChange?.(member, role)
  }

  const removeMember = (member: TeamMember) => {
    setMembers((current) => current.filter((m) => m.id !== member.id))
    setOpenMenu(null)
    setAnnouncement(`${member.name} was removed from the team.`)
    onRemove?.(member)
  }

  const q = query.trim().toLowerCase()
  const visible = members.filter((m) => !q || `${m.name} ${m.email}`.toLowerCase().includes(q))
  const usedSeats = members.filter((m) => m.status !== 'Deactivated').length

  return (
    <section className={'rounded-xl border border-gray-800 bg-gray-900 ' + (className ?? '')}>
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium text-gray-100">Team members</h2>
            <p className="mt-0.5 text-[13px] text-gray-400">Invite teammates to Northwind and manage what they can access.</p>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <div className="h-1 w-20 overflow-hidden rounded-full bg-gray-800">
              <div className="h-full rounded-full bg-blue-500 transition-all duration-300" style={{ width: `${Math.min((usedSeats / seatLimit) * 100, 100)}%` }} />
            </div>
            <span className="text-xs text-gray-400 tabular-nums">
              {usedSeats} of {seatLimit} seats
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-start">
          <div
            onClick={() => draftRef.current?.focus()}
            className="flex min-h-9 flex-1 cursor-text flex-wrap items-center gap-1.5 rounded-lg border border-gray-700 bg-gray-950 px-2 py-1.5 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500"
          >
            {chips.map((chip, index) => (
              <span
                key={`${chip.email}-${index}`}
                title={chip.valid ? undefined : 'Not a valid email address'}
                className={
                  chip.valid
                    ? 'inline-flex h-6 items-center gap-1 rounded-md bg-gray-800 pr-1 pl-2 text-xs text-gray-200'
                    : 'inline-flex h-6 items-center gap-1 rounded-md bg-red-500/10 pr-1 pl-2 text-xs text-red-300 ring-1 ring-red-500/30 ring-inset'
                }
              >
                <span>{chip.email}</span>
                <button
                  type="button"
                  aria-label={`Remove ${chip.email}`}
                  onClick={() => setChips((current) => current.filter((_, i) => i !== index))}
                  className="flex size-4 items-center justify-center rounded opacity-60 hover:opacity-100"
                >
                  &times;
                </button>
              </span>
            ))}
            <input
              ref={draftRef}
              type="text"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              onBlur={() => {
                addChips(draft)
                setDraft('')
              }}
              aria-label="Email addresses to invite"
              aria-describedby="invite-hint"
              placeholder="Add emails, separated by commas"
              className="h-6 min-w-40 flex-1 border-0 bg-transparent p-0 px-1 text-[13px] text-gray-100 placeholder:text-gray-500 focus:ring-0"
            />
          </div>
          <div className="flex gap-2">
            <select
              aria-label="Role for new invites"
              value={inviteRole}
              onChange={(event) => setInviteRole(event.target.value as TeamRole)}
              className="h-9 flex-1 rounded-lg border-gray-700 bg-gray-950 py-0 pr-8 pl-3 text-[13px] text-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 sm:flex-none"
            >
              <option>Viewer</option>
              <option>Editor</option>
              <option>Admin</option>
            </select>
            <button
              type="button"
              disabled={validCount === 0}
              onClick={sendInvites}
              className="inline-flex h-9 shrink-0 items-center rounded-lg bg-blue-500 px-3.5 text-[13px] font-medium text-white hover:bg-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-offset-gray-900"
            >
              {validCount > 1 ? `Send ${validCount} invites` : 'Send invite'}
            </button>
          </div>
        </div>
        <p id="invite-hint" className={invalidCount ? 'mt-2 text-xs text-red-400' : 'mt-2 text-xs text-gray-400'}>
          {invalidCount
            ? `${invalidCount} ${invalidCount > 1 ? 'addresses aren’t' : 'address isn’t'} valid. Fix or remove ${invalidCount > 1 ? 'them' : 'it'} before sending.`
            : 'Separate with commas or press Enter.'}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-gray-800 px-4 py-3 sm:px-5">
        <label className="relative block w-full max-w-64">
          <span className="sr-only">Search members</span>
          <svg className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-gray-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="9" cy="9" r="6" />
            <path d="m14 14 4 4" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or email"
            className="h-8 w-full rounded-lg border-gray-700 bg-gray-950 py-0 pr-2 pl-8 text-[13px] text-gray-100 placeholder:text-gray-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        </label>
        <span className="shrink-0 text-xs text-gray-400 tabular-nums">
          {q ? `${visible.length} of ` : ''}
          {members.length} members
        </span>
      </div>

      <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_9rem_6.5rem_6.5rem_2rem] gap-x-3 border-t border-gray-800 bg-gray-950/40 px-5 py-2 text-xs font-medium text-gray-400 sm:grid">
        <span>Member</span>
        <span>Role</span>
        <span>Status</span>
        <span>Last active</span>
        <span />
      </div>
      <ul className="divide-y divide-gray-800 border-t border-gray-800">
        {visible.map((member) => (
          <li
            key={member.id}
            data-status={member.status}
            data-fresh={freshIds.includes(member.id) ? '' : undefined}
            className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors duration-700 data-[fresh]:bg-blue-500/10 sm:grid-cols-[minmax(0,1fr)_9rem_6.5rem_6.5rem_2rem] sm:gap-y-0 sm:px-5"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gray-800 text-xs font-medium text-gray-300 group-data-[status=Invited]:border group-data-[status=Invited]:border-dashed group-data-[status=Invited]:border-gray-600 group-data-[status=Invited]:bg-transparent group-data-[status=Deactivated]:text-gray-500">
                {initials(member.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-gray-100">{member.name}</p>
                <p className="truncate text-xs text-gray-400">{member.email}</p>
              </div>
            </div>
            <div className="col-span-2 row-start-2 flex items-center gap-2.5 pl-11 sm:contents">
              <div className="flex items-center gap-1.5">
                <select
                  aria-label={`Role for ${member.name}`}
                  value={member.role}
                  disabled={member.status === 'Deactivated'}
                  onChange={(event) => changeRole(member, event.target.value as TeamRole)}
                  className="h-7 rounded-md border-0 bg-transparent py-0 pr-7 pl-2 text-[13px] text-gray-200 hover:bg-gray-800 focus:ring-2 focus:ring-blue-500 disabled:text-gray-500 disabled:hover:bg-transparent"
                >
                  <option>Viewer</option>
                  <option>Editor</option>
                  <option>Admin</option>
                </select>
                <span aria-hidden="true" className={'flex items-center gap-1 text-xs text-green-400 transition-opacity duration-300 ' + (savedId === member.id ? 'opacity-100' : 'opacity-0')}>
                  <svg className="size-3" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="m3 8.5 3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span className="hidden sm:inline">Saved</span>
                </span>
              </div>
              <span className="flex items-center gap-1.5 text-xs whitespace-nowrap text-gray-300">
                <span className={`size-1.5 rounded-full ${DOT[member.status]}`} />
                {member.status}
              </span>
              <span className="ml-auto text-xs whitespace-nowrap text-gray-400 tabular-nums sm:ml-0">{member.lastActive}</span>
            </div>
            <div className="relative col-start-2 row-start-1 justify-self-end sm:col-start-auto sm:row-start-auto">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={openMenu === member.id}
                aria-label={`More actions for ${member.name}`}
                onClick={() => setOpenMenu(openMenu === member.id ? null : member.id)}
                className="flex size-8 items-center justify-center rounded-md text-gray-400 hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
              >
                <svg className="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <circle cx="3" cy="8" r="1.25" />
                  <circle cx="8" cy="8" r="1.25" />
                  <circle cx="13" cy="8" r="1.25" />
                </svg>
              </button>
              {openMenu === member.id && (
                <div role="menu" className="absolute top-9 right-0 z-20 w-44 rounded-lg border border-gray-700 bg-gray-900 p-1 shadow-sm">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      void navigator.clipboard?.writeText(member.email)
                      setOpenMenu(null)
                      setAnnouncement(`Copied ${member.email}.`)
                    }}
                    className="w-full rounded-md px-2.5 py-1.5 text-left text-[13px] text-gray-200 hover:bg-gray-800"
                  >
                    Copy email
                  </button>
                  <button type="button" role="menuitem" onClick={() => removeMember(member)} className="w-full rounded-md px-2.5 py-1.5 text-left text-[13px] text-red-400 hover:bg-red-500/10">
                    Remove from team
                  </button>
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p className="border-t border-gray-800 px-5 py-10 text-center text-[13px] text-gray-400">No members match your search.</p>}
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </section>
  )
}
