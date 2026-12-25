import { useEffect, useRef, useState } from 'react'

export type MatrixRole = { id: string; name: string; locked?: boolean; isNew?: boolean }
export type MatrixPermission = { id: string; label: string; description: string }
export type MatrixGroup = { name: string; permissions: MatrixPermission[] }
export type Grants = Record<string, boolean>

export type RolesPermissionsMatrixVariant1DarkProps = {
  groups?: MatrixGroup[]
  roles?: MatrixRole[]
  grants?: Grants
  onSave?: (roles: MatrixRole[], grants: Grants) => void
  className?: string
}

const defaultGroups: MatrixGroup[] = [
  {
    name: 'Projects',
    permissions: [
      { id: 'proj.view', label: 'View projects', description: 'Browse projects and read files' },
      { id: 'proj.edit', label: 'Create and edit projects', description: 'Change content, settings and files' },
      { id: 'proj.delete', label: 'Delete projects', description: 'Permanently remove a project' },
      { id: 'proj.int', label: 'Manage integrations', description: 'Connect GitHub, Slack and Linear' },
    ],
  },
  {
    name: 'Billing',
    permissions: [
      { id: 'bill.view', label: 'View invoices', description: 'Download past invoices and receipts' },
      { id: 'bill.card', label: 'Update payment method', description: 'Change the card on file' },
      { id: 'bill.plan', label: 'Change plan', description: 'Upgrade, downgrade or cancel' },
    ],
  },
  {
    name: 'Members',
    permissions: [
      { id: 'mem.invite', label: 'Invite members', description: 'Send invites by email' },
      { id: 'mem.role', label: 'Change member roles', description: 'Promote or demote teammates' },
      { id: 'mem.remove', label: 'Remove members', description: 'Revoke workspace access' },
    ],
  },
  {
    name: 'API',
    permissions: [
      { id: 'api.keys', label: 'Create API keys', description: 'Issue scoped keys for scripts' },
      { id: 'api.hooks', label: 'Manage webhooks', description: 'Add endpoints and rotate secrets' },
    ],
  },
]

const defaultRoles: MatrixRole[] = [
  { id: 'viewer', name: 'Viewer' },
  { id: 'editor', name: 'Editor' },
  { id: 'admin', name: 'Admin' },
  { id: 'owner', name: 'Owner', locked: true },
]

function buildDefaultGrants(groups: MatrixGroup[]): Grants {
  const all = groups.flatMap((g) => g.permissions.map((p) => p.id))
  const byRole: Record<string, string[]> = {
    viewer: ['proj.view', 'bill.view'],
    editor: ['proj.view', 'proj.edit', 'proj.int', 'bill.view', 'mem.invite', 'api.keys'],
    admin: all.filter((id) => id !== 'bill.plan'),
    owner: all,
  }
  const grants: Grants = {}
  Object.entries(byRole).forEach(([role, ids]) => ids.forEach((id) => (grants[`${role}:${id}`] = true)))
  return grants
}

const BOX = 'size-4 rounded border-gray-600 text-blue-500 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 bg-gray-800 checked:bg-blue-500 indeterminate:bg-blue-500 focus:ring-offset-gray-900'
const STICKY = 'sticky left-0 z-10 border-r border-gray-800 bg-gray-900'
const HEAD_TH = ' min-w-44 px-4 py-3 text-left text-xs font-medium text-gray-400 sm:min-w-64 sm:px-5'
const ROW_TH = ' px-4 py-2.5 text-left font-normal group-hover:bg-gray-800 sm:px-5'

function ColumnCheckbox({ role, checked, partial, onToggle }: { role: MatrixRole; checked: boolean; partial: boolean; onToggle: (on: boolean) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = partial
  }, [partial])
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      disabled={role.locked}
      onChange={(event) => onToggle(event.target.checked)}
      aria-label={`Grant every permission to ${role.name}`}
      className={BOX}
    />
  )
}

/**
 * Copy-and-own Tailwind component. Grouped permission matrix with column toggles,
 * a locked Owner column, editable custom roles and a sticky unsaved-changes footer.
 */
export function RolesPermissionsMatrixVariant1Dark({ groups = defaultGroups, roles: initialRoles = defaultRoles, grants: initialGrants, onSave, className }: RolesPermissionsMatrixVariant1DarkProps) {
  const [baseline, setBaseline] = useState(() => ({ roles: initialRoles, grants: initialGrants ?? buildDefaultGrants(groups) }))
  const [roles, setRoles] = useState<MatrixRole[]>(baseline.roles)
  const [grants, setGrants] = useState<Grants>(baseline.grants)
  const [announcement, setAnnouncement] = useState('')
  const newRoleRef = useRef<HTMLInputElement>(null)
  const [focusNew, setFocusNew] = useState(false)

  useEffect(() => {
    if (focusNew && newRoleRef.current) {
      newRoleRef.current.focus()
      newRoleRef.current.select()
      setFocusNew(false)
    }
  }, [focusNew])

  const all = groups.flatMap((g) => g.permissions.map((p) => p.id))
  const isChanged = (key: string) => !!grants[key] !== !!baseline.grants[key]

  const changeCount = roles.reduce((count, role) => {
    const old = baseline.roles.find((r) => r.id === role.id)
    let n = !old || old.name !== role.name ? 1 : 0
    all.forEach((p) => {
      if (isChanged(`${role.id}:${p}`)) n++
    })
    return count + n
  }, 0)

  const setCell = (key: string, on: boolean) => setGrants((current) => ({ ...current, [key]: on }))
  const setColumn = (roleId: string, on: boolean) =>
    setGrants((current) => {
      const next = { ...current }
      all.forEach((p) => (next[`${roleId}:${p}`] = on))
      return next
    })

  const addRole = () => {
    const id = `custom-${Date.now()}`
    setRoles((current) => [...current.slice(0, -1), { id, name: 'Custom role', isNew: true }, current[current.length - 1]])
    setFocusNew(true)
    setAnnouncement('Custom role column added. Name it, then pick its permissions.')
  }

  const discard = () => {
    setRoles(baseline.roles)
    setGrants(baseline.grants)
    setAnnouncement('Changes discarded.')
  }

  const save = () => {
    setBaseline({ roles, grants })
    setAnnouncement(`${changeCount} ${changeCount === 1 ? 'change' : 'changes'} saved.`)
    onSave?.(roles, grants)
  }

  return (
    <section className={'rounded-xl border border-gray-800 bg-gray-900 ' + (className ?? '')}>
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        <div>
          <h2 className="text-[15px] font-medium text-gray-100">Roles &amp; permissions</h2>
          <p className="mt-0.5 text-[13px] text-gray-400">Choose what each role can do across the Northwind workspace.</p>
        </div>
        <button
          type="button"
          onClick={addRole}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-gray-700 bg-gray-900 px-3 text-[13px] font-medium text-gray-200 hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none focus-visible:ring-offset-gray-900"
        >
          <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M8 3v10M3 8h10" strokeLinecap="round" />
          </svg>
          Custom role
        </button>
      </div>

      <div className="overflow-x-auto border-t border-gray-800">
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          <thead>
            <tr>
              <th scope="col" className={STICKY + HEAD_TH}>
                Permission
              </th>
              {roles.map((role) => {
                const on = all.filter((p) => grants[`${role.id}:${p}`]).length
                return (
                  <th key={role.id} scope="col" className="min-w-24 px-3 py-3 align-bottom font-normal">
                    <div className="flex flex-col items-center gap-2">
                      {role.isNew ? (
                        <input
                          ref={newRoleRef}
                          type="text"
                          value={role.name}
                          aria-label="Custom role name"
                          onChange={(event) => setRoles((current) => current.map((r) => (r.id === role.id ? { ...r, name: event.target.value } : r)))}
                          className="h-7 w-24 rounded-md border-gray-700 bg-gray-950 px-2 text-center text-xs font-medium text-gray-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                        />
                      ) : (
                        <span className="flex items-center gap-1 text-xs font-medium text-gray-200">
                          {role.name}
                          {role.locked && (
                            <svg className="size-3 text-gray-400" viewBox="0 0 16 16" fill="currentColor" aria-label="Locked">
                              <path d="M5 7V5a3 3 0 1 1 6 0v2h.5A1.5 1.5 0 0 1 13 8.5v5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 13.5v-5A1.5 1.5 0 0 1 4.5 7H5Zm1.5 0h3V5a1.5 1.5 0 0 0-3 0v2Z" />
                            </svg>
                          )}
                        </span>
                      )}
                      <ColumnCheckbox role={role} checked={on === all.length} partial={on > 0 && on < all.length} onToggle={(value) => setColumn(role.id, value)} />
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => [
              <tr key={group.name}>
                <th colSpan={roles.length + 1} scope="colgroup" className="border-y border-gray-800 bg-gray-950/60 px-0 py-1.5 text-left text-xs font-medium text-gray-400">
                  <span className="sticky left-0 px-4 sm:px-5">{group.name}</span>
                </th>
              </tr>,
              ...group.permissions.map((permission) => (
                <tr key={permission.id} className="group">
                  <th scope="row" className={STICKY + ROW_TH}>
                    <span className="block text-gray-100">{permission.label}</span>
                    <span className="hidden text-xs text-gray-400 sm:block">{permission.description}</span>
                  </th>
                  {roles.map((role) => {
                    const key = `${role.id}:${permission.id}`
                    return (
                      <td key={key} data-changed={isChanged(key) ? '' : undefined} className="px-3 py-2.5 text-center group-hover:bg-gray-800 data-[changed]:bg-blue-500/10">
                        <input
                          type="checkbox"
                          checked={!!grants[key]}
                          disabled={role.locked}
                          title={role.locked ? 'Owners always have every permission' : undefined}
                          onChange={(event) => setCell(key, event.target.checked)}
                          aria-label={`${role.name}: ${permission.label}`}
                          className={BOX}
                        />
                      </td>
                    )
                  })}
                </tr>
              )),
            ])}
          </tbody>
        </table>
      </div>

      {changeCount > 0 && (
        <div className="sticky bottom-0 z-20 flex items-center justify-between gap-3 rounded-b-xl border-t border-gray-800 bg-gray-900 px-4 py-3 sm:px-5">
          <p className="text-[13px] text-gray-300">
            <span className="font-medium text-gray-100 tabular-nums">
              {changeCount} {changeCount === 1 ? 'change' : 'changes'}
            </span>{' '}
            <span className="hidden sm:inline">· not saved yet</span>
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={discard} className="h-8 rounded-lg px-3 text-[13px] font-medium text-gray-300 hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none">
              Discard
            </button>
            <button
              type="button"
              onClick={save}
              className="h-8 rounded-lg bg-blue-500 px-3 text-[13px] font-medium text-white hover:bg-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none focus-visible:ring-offset-gray-900"
            >
              Save changes
            </button>
          </div>
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </section>
  )
}
