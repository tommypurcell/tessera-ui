import { useState } from 'react'

export type SeatInvite = { id: string; email: string; initials: string; meta: string }

export type SeatManagerVariant1DarkProps = {
  planLabel?: string
  pricePerSeat?: number
  seats?: number
  members?: number
  maxSeats?: number
  daysLeft?: number
  cycleDays?: number
  renewsOn?: string
  cardLabel?: string
  invites?: SeatInvite[]
  onResend?: (invite: SeatInvite) => void
  onSave?: (value: { seats: number; revokedInviteIds: string[] }) => void
  className?: string
}

const defaultInvites: SeatInvite[] = [
  { id: 'inv_dw', email: 'dana.whitfield@northwind.dev', initials: 'DW', meta: 'Member · invited 2 days ago' },
  { id: 'inv_ro', email: 'r.okafor@northwind.dev', initials: 'RO', meta: 'Admin · invited 5 days ago' },
  { id: 'inv_lb', email: 'lena.brandt@fieldwork.studio', initials: 'LB', meta: 'Guest · invited Mar 9' },
]

const money = (n: number) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const focusRing = 'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none'
const stepButton = `inline-flex h-full w-8 items-center justify-center text-gray-400 hover:bg-gray-800/60 disabled:cursor-not-allowed disabled:opacity-30 ${focusRing}`

/**
 * Copy-and-own Tailwind component. Seat pips, a seat stepper with a live proration line, pending invites
 * with Resend and Revoke, and a Save button that only enables when something changed.
 */
export function SeatManagerVariant1Dark({
  planLabel = 'Team plan',
  pricePerSeat = 48,
  seats: initialSeats = 12,
  members = 6,
  maxSeats = 50,
  daysLeft = 20,
  cycleDays = 30,
  renewsOn = 'Apr 1',
  cardLabel = 'Visa 4242',
  invites: initialInvites = defaultInvites,
  onResend,
  onSave,
  className,
}: SeatManagerVariant1DarkProps) {
  const [base, setBase] = useState(initialSeats)
  const [seats, setSeats] = useState(initialSeats)
  const [invites, setInvites] = useState(initialInvites)
  const [revoked, setRevoked] = useState<string[]>([])
  const [resent, setResent] = useState<Record<string, boolean>>({})
  const [saved, setSaved] = useState('')

  const pending = invites.length - revoked.length
  const used = members + pending
  const delta = seats - base
  const changes = (delta ? 1 : 0) + revoked.length
  const monthly = `$${(seats * pricePerSeat).toLocaleString('en-US')}/mo`
  const prorated = (Math.abs(delta) * pricePerSeat * daysLeft) / cycleDays

  const proration =
    delta > 0
      ? `+${money(prorated)} prorated today, then ${monthly}`
      : delta < 0
        ? `−${money(prorated)} credit on next invoice, then ${monthly}`
        : `${monthly} · renews ${renewsOn}`

  const step = (by: number) => {
    setSaved('')
    setSeats((s) => s + by)
  }

  const toggleRevoke = (id: string) => {
    setSaved('')
    if (revoked.includes(id)) {
      const next = revoked.filter((r) => r !== id)
      setRevoked(next)
      setSeats((s) => Math.max(s, members + invites.length - next.length))
    } else {
      setRevoked([...revoked, id])
    }
  }

  const resend = (invite: SeatInvite) => {
    setResent((r) => ({ ...r, [invite.id]: true }))
    onResend?.(invite)
    window.setTimeout(() => setResent((r) => ({ ...r, [invite.id]: false })), 2000)
  }

  const save = () => {
    const parts: string[] = []
    if (delta) parts.push(`${seats} seats${delta > 0 ? `, ${money(prorated)} charged to ${cardLabel}` : ''}`)
    if (revoked.length) parts.push(`${revoked.length} ${revoked.length === 1 ? 'invite' : 'invites'} revoked`)
    onSave?.({ seats, revokedInviteIds: revoked })
    setInvites(invites.filter((i) => !revoked.includes(i.id)))
    setRevoked([])
    setBase(seats)
    setSaved(`Saved · ${parts.join(' · ')}`)
  }

  const reset = () => {
    setRevoked([])
    setSeats(base)
  }

  return (
    <section aria-label="Seats" className={`rounded-xl border border-gray-800 bg-gray-900 text-[13px] text-gray-100 ${className ?? ''}`}>
      <div className="p-5">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium">Seats</h2>
            <p className="mt-0.5 text-xs text-gray-400">
              {planLabel} · ${pricePerSeat} per seat / mo
            </p>
          </div>
          <p className="text-gray-400 tabular-nums">
            <span className="text-gray-100">{used}</span> of {seats} used
          </p>
        </div>
        <div className="mt-4 flex flex-wrap gap-1" role="img" aria-label={`${used} of ${seats} seats used`}>
          {Array.from({ length: seats }, (_, i) => (
            <span
              key={i}
              className={`size-3.5 rounded-[3px] ${
                i < members ? 'bg-blue-500' : i < used ? 'bg-blue-300/60' : i >= base ? 'border border-dashed border-blue-500 bg-gray-900' : 'bg-gray-700'
              }`}
            />
          ))}
        </div>
        <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-400 tabular-nums">
          <li className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-blue-500" />
            {members} members
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-blue-300/60" />
            {pending} pending
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-gray-700" />
            {seats - used} open
          </li>
        </ul>

        <div className="mt-5 flex items-center justify-between gap-3 rounded-lg bg-gray-800/60 px-3 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="font-medium">Total seats</p>
            <p className="text-xs text-gray-400 tabular-nums">{proration}</p>
          </div>
          <div className="inline-flex h-8 shrink-0 items-center rounded-md border border-gray-800 bg-gray-900" role="group" aria-label="Seat count">
            <button type="button" aria-label="Remove a seat" disabled={seats <= used} onClick={() => step(-1)} className={`${stepButton} rounded-l-md`}>
              <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <path d="M3.5 8h9" strokeLinecap="round" />
              </svg>
            </button>
            <span className="w-9 border-x border-gray-800 text-center font-medium tabular-nums" aria-live="polite">
              {seats}
            </span>
            <button type="button" aria-label="Add a seat" disabled={seats >= maxSeats} onClick={() => step(1)} className={`${stepButton} rounded-r-md`}>
              <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
                <path d="M8 3.5v9M3.5 8h9" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-800 px-5 pt-4 pb-2">
        <p className="text-xs text-gray-400">Pending invites</p>
        <ul className="mt-1 divide-y divide-gray-800">
          {invites.map((invite) => {
            const isRevoked = revoked.includes(invite.id)
            return (
              <li key={invite.id} className={`flex items-center gap-3 py-2.5 ${isRevoked ? 'opacity-50' : ''}`}>
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gray-800 text-xs font-medium text-gray-400">{invite.initials}</span>
                <div className="min-w-0 flex-1">
                  <p className={`truncate ${isRevoked ? 'line-through' : ''}`}>{invite.email}</p>
                  <p className="truncate text-xs text-gray-400">{resent[invite.id] ? `${invite.meta.split(' · ')[0]} · resent just now` : invite.meta}</p>
                </div>
                {!isRevoked && (
                  <button
                    type="button"
                    disabled={resent[invite.id]}
                    onClick={() => resend(invite)}
                    className={`rounded px-1.5 py-1 font-medium text-gray-400 hover:bg-gray-800/60 hover:text-gray-100 ${focusRing}`}
                  >
                    {resent[invite.id] ? 'Sent' : 'Resend'}
                  </button>
                )}
                <button
                  type="button"
                  aria-label={isRevoked ? `Undo revoke for ${invite.email}` : `Revoke invite for ${invite.email}`}
                  onClick={() => toggleRevoke(invite.id)}
                  className={`rounded px-1.5 py-1 font-medium text-red-400 hover:bg-red-500/10 ${focusRing}`}
                >
                  {isRevoked ? 'Undo' : 'Revoke'}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <footer className="flex items-center justify-between gap-3 border-t border-gray-800 px-5 py-3">
        <p role="status" aria-live="polite" className={`min-w-0 ${saved && !changes ? 'text-green-400' : 'text-gray-400'}`}>
          {saved && !changes ? (
            <>
              <span aria-hidden="true">✓</span> {saved}
            </>
          ) : changes ? (
            `${changes} unsaved ${changes === 1 ? 'change' : 'changes'}`
          ) : (
            'No unsaved changes'
          )}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          {changes > 0 && (
            <button type="button" onClick={reset} className={`h-8 rounded-md px-2.5 font-medium text-gray-400 hover:bg-gray-800/60 ${focusRing}`}>
              Reset
            </button>
          )}
          <button
            type="button"
            disabled={!changes}
            onClick={save}
            className={`h-8 rounded-md bg-blue-500 px-3 font-medium text-white hover:bg-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 disabled:cursor-not-allowed disabled:opacity-40 ${focusRing}`}
          >
            Save
          </button>
        </div>
      </footer>
    </section>
  )
}
