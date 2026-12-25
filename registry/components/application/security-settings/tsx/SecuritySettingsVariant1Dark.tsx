import { useMemo, useRef, useState } from 'react'
import type { ClipboardEvent, KeyboardEvent } from 'react'

export type SecuritySession = {
  id: string
  device: string
  client: string
  location: string
  lastActive: string
  kind: 'laptop' | 'phone' | 'desktop' | 'tablet'
  current?: boolean
}

export type SecuritySettingsVariant1DarkProps = {
  passwordLastChanged?: string
  setupKey?: string
  recoveryCodes?: string[]
  sessions?: SecuritySession[]
  onPasswordChange?: (password: string) => void
  onTwoFactorChange?: (enabled: boolean) => void
  onRevokeSession?: (session: SecuritySession) => void
  className?: string
}

const defaultSessions: SecuritySession[] = [
  { id: 's1', device: 'MacBook Pro', client: 'Chrome 131', location: 'Lisbon, Portugal', lastActive: 'Active now', kind: 'laptop', current: true },
  { id: 's2', device: 'iPhone 16', client: 'Safari', location: 'Lisbon, Portugal', lastActive: '2 hours ago', kind: 'phone' },
  { id: 's3', device: 'Windows PC', client: 'Edge 131', location: 'Porto, Portugal', lastActive: 'Dec 19, 2026', kind: 'desktop' },
  { id: 's4', device: 'iPad Air', client: 'Northwind for iPad', location: 'Madrid, Spain', lastActive: 'Dec 3, 2026', kind: 'tablet' },
]

const defaultCodes = ['k7f3-q9mz', 'b2xw-81nd', 'r4tp-0vjc', 'm8ce-z5hs', 'w1gy-6kqa', 'p3nd-t7ru', 'h9vb-2lxe', 'c5sj-y4wo']
const FILL = ['bg-red-500', 'bg-amber-500', 'bg-green-500', 'bg-green-500']
const LABEL = ['Too short', 'Weak', 'Fair', 'Good', 'Strong']
const EMPTY = 'bg-gray-700'
const PRIMARY = 'h-8 rounded-lg bg-blue-500 px-3 text-[13px] font-medium text-white hover:bg-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-offset-gray-900'
const SECONDARY = 'h-8 rounded-lg border border-gray-700 bg-gray-900 px-3 text-[13px] font-medium text-gray-200 hover:bg-gray-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none focus-visible:ring-offset-gray-900'
const GHOST = 'h-8 rounded-lg px-3 text-[13px] font-medium text-gray-300 hover:bg-gray-800'
const RULE = 'flex items-center gap-1.5 data-[ok]:text-green-400'
const STEP = 'flex items-center gap-1.5 data-[current]:text-gray-100'

const ICONS: Record<SecuritySession['kind'], string> = {
  laptop: 'M4.5 4h11A1.5 1.5 0 0 1 17 5.5v6a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 11.5v-6A1.5 1.5 0 0 1 4.5 4ZM1.5 16h17',
  phone: 'M8 2h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM9 15h2',
  desktop: 'M3.5 3h13A1.5 1.5 0 0 1 18 4.5v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 12.5v-8A1.5 1.5 0 0 1 3.5 3ZM7 17h6M10 14v3',
  tablet: 'M6 2h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM9 15h2',
}

function passwordScore(value: string) {
  const rules = {
    len: value.length >= 12,
    case: /[a-z]/.test(value) && /[A-Z]/.test(value),
    num: /\d/.test(value),
    sym: /[^A-Za-z0-9]/.test(value),
  }
  let score = Object.values(rules).filter(Boolean).length
  if (value.length < 8) score = Math.min(score, value.length ? 1 : 0)
  return { score, rules }
}

// Placeholder pattern with three finder squares; not a scannable QR code.
function qrModules() {
  const cells: [number, number][] = []
  let seed = 7
  for (let y = 0; y < 25; y++) {
    for (let x = 0; x < 25; x++) {
      const fx = x < 7 ? x : x > 17 ? x - 18 : -1
      const fy = y < 7 ? y : y > 17 ? y - 18 : -1
      let on: boolean
      if (fx >= 0 && fy >= 0 && !(x > 17 && y > 17)) on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5)
      else if ((x < 8 && (y < 8 || y > 16)) || (x > 16 && y < 8)) on = false
      else {
        seed = (seed * 9301 + 49297) % 233280
        on = seed / 233280 > 0.52
      }
      if (on) cells.push([x, y])
    }
  }
  return cells
}

/**
 * Copy-and-own Tailwind component. Security settings with an inline password change and
 * strength meter, a 3-step two-factor setup, and revocable active sessions.
 */
export function SecuritySettingsVariant1Dark({
  passwordLastChanged = 'Sep 14, 2026',
  setupKey = 'JBSWY3DPEHPK3PXP',
  recoveryCodes = defaultCodes,
  sessions: initialSessions = defaultSessions,
  onPasswordChange,
  onTwoFactorChange,
  onRevokeSession,
  className,
}: SecuritySettingsVariant1DarkProps) {
  const [pwOpen, setPwOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [pwMeta, setPwMeta] = useState(`Last changed ${passwordLastChanged}`)
  const [twoFactor, setTwoFactor] = useState<'off' | 'setup' | 'on'>('off')
  const [step, setStep] = useState(1)
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', ''])
  const [copied, setCopied] = useState<string | null>(null)
  const [sessions, setSessions] = useState(initialSessions)
  const [announcement, setAnnouncement] = useState('')
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const qr = useMemo(qrModules, [])
  const { score, rules } = passwordScore(password)

  const copy = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text)
    setCopied(id)
    setTimeout(() => setCopied(null), 1500)
  }

  const toggleTwoFactor = () => {
    if (twoFactor === 'off') {
      setTwoFactor('setup')
      setStep(1)
      setDigits(['', '', '', '', '', ''])
      setAnnouncement('Two-factor setup started.')
    } else {
      setTwoFactor('off')
      setAnnouncement('Two-factor authentication turned off.')
      onTwoFactorChange?.(false)
    }
  }

  const goTo = (next: number) => {
    setStep(next)
    if (next === 2) setTimeout(() => otpRefs.current[0]?.focus(), 0)
  }

  const setDigit = (index: number, raw: string) => {
    const value = raw.replace(/\D/g, '').slice(-1)
    setDigits((current) => current.map((d, i) => (i === index ? value : d)))
    if (value) otpRefs.current[index + 1]?.focus()
  }

  const handleOtpKey = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index]) otpRefs.current[index - 1]?.focus()
  }

  const handleOtpPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6).split('')
    if (!pasted.length) return
    event.preventDefault()
    setDigits(Array.from({ length: 6 }, (_, i) => pasted[i] ?? ''))
    otpRefs.current[Math.min(pasted.length, 5)]?.focus()
  }

  const downloadCodes = () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([`Northwind recovery codes\n\n${recoveryCodes.join('\n')}\n`], { type: 'text/plain' }))
    link.download = 'northwind-recovery-codes.txt'
    link.click()
    setAnnouncement('Recovery codes downloaded.')
  }

  const revoke = (session: SecuritySession) => {
    setSessions((current) => current.filter((s) => s.id !== session.id))
    setAnnouncement(`Signed out of ${session.device} · ${session.client}.`)
    onRevokeSession?.(session)
  }

  const signOutOthers = () => {
    const others = sessions.filter((s) => !s.current)
    setSessions((current) => current.filter((s) => s.current))
    setAnnouncement(`Signed out of ${others.length} other sessions.`)
    others.forEach((s) => onRevokeSession?.(s))
  }

  const stepLabels = [
    { n: 1, short: 'Scan', rest: ' code' },
    { n: 2, short: 'Verify', rest: '' },
    { n: 3, short: 'Recovery', rest: ' codes' },
  ]

  return (
    <section className={'divide-y divide-gray-800 rounded-xl border border-gray-800 bg-gray-900 ' + (className ?? '')}>
      <div className="px-4 py-4 sm:px-5">
        <h2 className="text-[15px] font-medium text-gray-100">Security</h2>
        <p className="mt-0.5 text-[13px] text-gray-400">Manage how you sign in to Northwind and where you’re signed in.</p>
      </div>

      <div className="px-4 py-4 sm:px-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[13px] font-medium text-gray-100">Password</p>
            <p className="mt-0.5 text-xs text-gray-400">{pwMeta}</p>
          </div>
          {!pwOpen && (
            <button type="button" aria-expanded={pwOpen} aria-controls="pw-panel" onClick={() => setPwOpen(true)} className={'shrink-0 ' + SECONDARY}>
              Change
            </button>
          )}
        </div>
        {pwOpen && (
          <div id="pw-panel" className="mt-4 max-w-sm">
            <label htmlFor="new-password" className="text-xs font-medium text-gray-300">
              New password
            </label>
            <div className="relative mt-1.5">
              <input
                id="new-password"
                autoFocus
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                aria-describedby="pw-strength"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-9 w-full rounded-lg border-gray-700 bg-gray-950 pr-16 text-[13px] text-gray-100 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-1 right-1 rounded-md px-2 text-xs font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-100"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <div className="mt-2.5 flex items-center gap-3">
              <div className="flex flex-1 gap-1" aria-hidden="true">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={'h-1 flex-1 rounded-full transition-colors ' + (i < score ? FILL[score - 1] : EMPTY)} />
                ))}
              </div>
              <span id="pw-strength" aria-live="polite" className="w-20 text-right text-xs text-gray-400">
                {LABEL[score]}
              </span>
            </div>
            <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-gray-400">
              <li data-ok={rules.len ? '' : undefined} className={RULE}>● 12+ characters</li>
              <li data-ok={rules.case ? '' : undefined} className={RULE}>● Upper and lower case</li>
              <li data-ok={rules.num ? '' : undefined} className={RULE}>● A number</li>
              <li data-ok={rules.sym ? '' : undefined} className={RULE}>● A symbol</li>
            </ul>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                disabled={score < 3}
                onClick={() => {
                  onPasswordChange?.(password)
                  setPwOpen(false)
                  setPassword('')
                  setPwMeta('Last changed just now')
                  setAnnouncement('Password updated.')
                }}
                className={PRIMARY}
              >
                Update password
              </button>
              <button
                type="button"
                onClick={() => {
                  setPwOpen(false)
                  setPassword('')
                }}
                className={GHOST}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-4 sm:px-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-[13px] font-medium text-gray-100">
              Two-factor authentication
              {twoFactor === 'on' && <span className="rounded-full bg-green-500/10 px-1.5 py-0.5 text-[11px] font-medium text-green-400">On</span>}
            </p>
            <p className="mt-0.5 text-xs text-gray-400">
              {twoFactor === 'on' ? `Authenticator app · ${recoveryCodes.length} recovery codes left` : 'Require a code from an authenticator app when you sign in.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={twoFactor !== 'off'}
            aria-label="Two-factor authentication"
            onClick={toggleTwoFactor}
            className="group relative mt-0.5 h-5 w-9 shrink-0 rounded-full bg-gray-700 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none aria-checked:bg-blue-500 focus-visible:ring-offset-gray-900"
          >
            <span className="absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition-transform group-aria-checked:translate-x-4" />
          </button>
        </div>

        {twoFactor === 'setup' && (
          <div className="mt-4 rounded-lg border border-gray-800">
            <ol className="flex gap-4 border-b border-gray-800 px-4 py-2.5 text-xs text-gray-400">
              {stepLabels.map((label) => (
                <li key={label.n} data-current={label.n === step ? '' : undefined} className={STEP}>
                  <span className="flex size-4 items-center justify-center rounded-full border border-current text-[10px] tabular-nums">{label.n < step ? '✓' : label.n}</span>
                  <span>
                    {label.short}
                    {label.rest && <span className="hidden sm:inline">{label.rest}</span>}
                  </span>
                </li>
              ))}
            </ol>

            {step === 1 && (
              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
                <div className="w-fit shrink-0 rounded-lg border border-gray-700 bg-white p-2">
                  <svg className="size-28 text-gray-900" viewBox="0 0 25 25" shapeRendering="crispEdges" role="img" aria-label="QR code for your authenticator app">
                    {qr.map(([x, y]) => (
                      <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
                    ))}
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-gray-300">Scan this code with 1Password, Authy or Google Authenticator.</p>
                  <p className="mt-3 text-xs text-gray-400">Can’t scan it? Enter this setup key instead:</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <code className="rounded-md bg-gray-800 px-2 py-1 font-mono text-[13px] tracking-wide text-gray-100">{setupKey.replace(/(.{4})(?=.)/g, '$1 ')}</code>
                    <button type="button" onClick={() => copy('key', setupKey)} className="h-7 rounded-md px-2 text-xs font-medium text-blue-400 hover:bg-blue-500/10">
                      {copied === 'key' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <button type="button" onClick={() => goTo(2)} className={'mt-4 ' + PRIMARY}>
                    Continue
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="p-4">
                <p className="text-[13px] text-gray-300">Enter the 6-digit code your app shows for Northwind.</p>
                <div className="mt-3 flex gap-1.5 sm:gap-2">
                  {digits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        otpRefs.current[index] = el
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      autoComplete={index ? 'off' : 'one-time-code'}
                      aria-label={`Digit ${index + 1} of 6`}
                      value={digit}
                      onChange={(event) => setDigit(index, event.target.value)}
                      onKeyDown={(event) => handleOtpKey(index, event)}
                      onPaste={handleOtpPaste}
                      className="h-11 w-10 rounded-lg border-gray-700 bg-gray-950 p-0 text-center font-mono text-lg text-gray-100 tabular-nums focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  ))}
                </div>
                <div className="mt-4 flex gap-2">
                  <button type="button" disabled={digits.join('').length !== 6} onClick={() => goTo(3)} className={PRIMARY}>
                    Verify
                  </button>
                  <button type="button" onClick={() => goTo(1)} className={GHOST}>
                    Back
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="p-4">
                <p className="text-[13px] text-gray-300">Save these recovery codes somewhere safe. Each one works once if you lose your phone.</p>
                <ol className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-lg bg-gray-950 p-3 font-mono text-[13px] text-gray-100 tabular-nums sm:grid-cols-4">
                  {recoveryCodes.map((code) => (
                    <li key={code}>{code}</li>
                  ))}
                </ol>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={downloadCodes} className={SECONDARY}>
                    Download .txt
                  </button>
                  <button type="button" onClick={() => copy('codes', recoveryCodes.join('\n'))} className={SECONDARY}>
                    {copied === 'codes' ? 'Copied' : 'Copy all'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTwoFactor('on')
                      setAnnouncement('Two-factor authentication is on.')
                      onTwoFactorChange?.(true)
                    }}
                    className={'sm:ml-auto ' + PRIMARY}
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div>
            <p className="text-[13px] font-medium text-gray-100">Active sessions</p>
            <p className="mt-0.5 text-xs text-gray-400">{sessions.length === 1 ? 'Only this device is signed in.' : `${sessions.length} devices are signed in to your account.`}</p>
          </div>
          {sessions.length > 1 && (
            <button type="button" onClick={signOutOthers} className="text-[13px] font-medium text-blue-400 hover:text-blue-300 hover:underline">
              Sign out all other sessions
            </button>
          )}
        </div>
        <ul className="mt-3 divide-y divide-gray-800 rounded-lg border border-gray-800">
          {sessions.map((session) => (
            <li key={session.id} className="flex items-center gap-3 px-3 py-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-gray-800 text-gray-400">
                <svg className="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                  <path d={ICONS[session.kind]} />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-[13px] text-gray-100">
                  <span className="truncate">
                    {session.device} · {session.client}
                  </span>
                  {session.current && <span className="shrink-0 rounded-full bg-blue-500/10 px-1.5 py-0.5 text-[11px] font-medium text-blue-300">This device</span>}
                </p>
                <p className="truncate text-xs text-gray-400">
                  {session.location} · {session.lastActive}
                </p>
              </div>
              {!session.current && (
                <button
                  type="button"
                  aria-label={`Revoke ${session.device} session`}
                  onClick={() => revoke(session)}
                  className="h-7 shrink-0 rounded-md border border-gray-700 px-2.5 text-xs font-medium text-gray-300 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
                >
                  Revoke
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </section>
  )
}
