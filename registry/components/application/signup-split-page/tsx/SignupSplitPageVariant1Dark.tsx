import { useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'

export type SignupProvider = 'Google' | 'Apple' | 'GitHub'
export type TeamSize = '1–10' | '11–50' | '51–200' | '200+'

export type SignupDetails = { name: string; email: string; password: string }

export type SignupSplitPageVariant1DarkProps = {
  brand?: string
  defaultName?: string
  defaultEmail?: string
  /** Three short benefits shown over the image panel. */
  benefits?: { title: string; body: string }[]
  onCreateAccount?: (details: SignupDetails) => Promise<void> | void
  onFinish?: (workspace: { name: string; slug: string; size: TeamSize }) => void
  onProvider?: (provider: SignupProvider) => void
  onSignIn?: () => void
  className?: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const RULES = [
  { id: 'len', label: '12+ characters', test: /.{12,}/ },
  { id: 'upper', label: 'One uppercase letter', test: /[A-Z]/ },
  { id: 'num', label: 'One number', test: /\d/ },
  { id: 'sym', label: 'One symbol', test: /[^A-Za-z0-9]/ },
]
const LEVELS = [
  { label: '', text: 'text-gray-400', bar: 'bg-gray-700' },
  { label: 'Weak', text: 'text-red-400', bar: 'bg-red-500' },
  { label: 'Fair', text: 'text-amber-400', bar: 'bg-amber-400' },
  { label: 'Good', text: 'text-violet-400', bar: 'bg-violet-600' },
  { label: 'Strong', text: 'text-green-400', bar: 'bg-green-600' },
]
const SIZES: TeamSize[] = ['1–10', '11–50', '51–200', '200+']
const PROVIDERS: { name: SignupProvider; d: string }[] = [
  { name: 'Google', d: 'M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.19-1.79 4.13-1.15 1.15-2.93 2.4-6.05 2.4-4.83 0-8.6-3.89-8.6-8.72s3.77-8.72 8.6-8.72c2.6 0 4.51 1.03 5.91 2.35l2.31-2.31C18.75 1.44 16.13 0 12.48 0 5.87 0 .31 5.39.31 12s5.56 12 12.17 12c3.57 0 6.27-1.17 8.37-3.36 2.16-2.16 2.84-5.21 2.84-7.67 0-.76-.05-1.47-.17-2.05H12.48Z' },
  { name: 'Apple', d: 'M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.2 3.09 3.79 3.04 1.52-.07 2.09-.99 3.93-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.16-1.69 1.64-3.33 1.66-3.42-.04-.01-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.61 1.09Zm3.38-3.07c.84-1.01 1.4-2.43 1.25-3.83-1.21.05-2.66.8-3.53 1.82-.78.9-1.46 2.34-1.27 3.71 1.34.1 2.71-.69 3.55-1.7Z' },
  { name: 'GitHub', d: 'M12 .3a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.04c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22v3.29c0 .32.21.69.82.57A12 12 0 0 0 12 .3Z' },
]
const BENEFIT_ICONS = [
  'M3 4.5A1.5 1.5 0 0 1 4.5 3h11A1.5 1.5 0 0 1 17 4.5v2A1.5 1.5 0 0 1 15.5 8h-11A1.5 1.5 0 0 1 3 6.5v-2ZM3 12a1.5 1.5 0 0 1 1.5-1.5h6A1.5 1.5 0 0 1 12 12v3.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 3 15.5V12Z',
  'M15.3 5.3a.75.75 0 0 1 0 1.06L13.66 8H17a.75.75 0 0 1 0 1.5h-3.34l1.64 1.64a.75.75 0 1 1-1.06 1.06l-2.92-2.92a.75.75 0 0 1 0-1.06l2.92-2.92a.75.75 0 0 1 1.06 0ZM4.7 8.7a.75.75 0 0 1 1.06 0l2.92 2.92a.75.75 0 0 1 0 1.06L5.76 15.6a.75.75 0 1 1-1.06-1.06l1.64-1.64H3a.75.75 0 0 1 0-1.5h3.34L4.7 9.76a.75.75 0 0 1 0-1.06Z',
  'M10 1.94a.75.75 0 0 1 .5.19C12.1 3.56 14.1 4.4 16.25 4.5a.75.75 0 0 1 .72.66c.03.27.03.55.03.84 0 5.08-3.13 9.42-7.67 11.17a.75.75 0 0 1-.54 0C4.25 15.42 1 11.08 1 6c0-.29 0-.57.03-.84a.75.75 0 0 1 .72-.66C3.9 4.4 5.9 3.56 7.5 2.13a.75.75 0 0 1 .5-.19h2Z',
]

const ring = 'focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none'
const input =
  'mt-1.5 block h-10 w-full rounded-lg border border-gray-700 bg-gray-900 text-sm text-gray-100 placeholder:text-gray-500 focus:border-violet-400 focus:ring-2 focus:ring-violet-400/25 focus:outline-none'
const primary = `inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-violet-600 text-sm font-medium text-white shadow-sm hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50 ${ring}`

export default function SignupSplitPageVariant1Dark({
  brand = 'Kestrel',
  defaultName = 'Maya Lindqvist',
  defaultEmail = 'maya@alderhealth.com',
  benefits = [
    { title: 'Unlimited roadmaps and docs', body: 'for up to 10 editors, with guests free.' },
    { title: 'Two-way sync', body: 'with GitHub, Linear and Slack from day one.' },
    { title: 'SSO and SOC 2 Type II', body: 'on every plan, not just Enterprise.' },
  ],
  onCreateAccount,
  onFinish,
  onProvider,
  onSignIn,
  className = '',
}: SignupSplitPageVariant1DarkProps) {
  const [step, setStep] = useState<1 | 2>(1)
  const [motion, setMotion] = useState('')
  const [height, setHeight] = useState<number | undefined>(undefined)
  const [name, setName] = useState(defaultName)
  const [email, setEmail] = useState(defaultEmail)
  const [password, setPassword] = useState('')
  const [reveal, setReveal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [workspace, setWorkspace] = useState('')
  const [size, setSize] = useState<TeamSize>('11–50')
  const [opening, setOpening] = useState(false)
  const [status, setStatus] = useState('')
  const stepsRef = useRef<HTMLDivElement>(null)
  const paneRef = useRef<HTMLFormElement>(null)
  const wsRef = useRef<HTMLInputElement>(null)
  const entering = useRef(0)

  const met = RULES.filter((r) => r.test.test(password)).length
  const level = password ? Math.max(1, met) : 0
  const canCreate = met === 4 && name.trim() !== '' && EMAIL_RE.test(email.trim())
  const slug = workspace.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

  function morph(to: 1 | 2) {
    const dir = to === 2 ? 1 : -1
    setHeight(stepsRef.current?.offsetHeight)
    setMotion(dir > 0 ? 'opacity-0 -translate-x-4' : 'opacity-0 translate-x-4')
    window.setTimeout(() => {
      entering.current = dir
      setMotion(dir > 0 ? 'opacity-0 translate-x-4' : 'opacity-0 -translate-x-4')
      setStep(to)
    }, 160)
  }

  useLayoutEffect(() => {
    if (!entering.current) return
    entering.current = 0
    setHeight(paneRef.current?.offsetHeight)
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setMotion('')))
    const t = window.setTimeout(() => setHeight(undefined), 320)
    if (step === 2) wsRef.current?.focus()
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(t)
    }
  }, [step])

  async function create(e: FormEvent) {
    e.preventDefault()
    if (!canCreate || creating) return
    setCreating(true)
    await Promise.all([onCreateAccount?.({ name: name.trim(), email: email.trim(), password }), new Promise((r) => window.setTimeout(r, 900))])
    setCreating(false)
    setStatus('Account created. Step 2 of 2.')
    morph(2)
  }

  function finish(e: FormEvent) {
    e.preventDefault()
    if (!slug) return
    setOpening(true)
    setStatus('Workspace created')
    onFinish?.({ name: workspace.trim(), slug, size })
  }

  const defaultContent = (
    <>
      <style>{`@keyframes auth-drift{0%{transform:translate3d(0,0,0) scale(1)}100%{transform:translate3d(4%,-6%,0) scale(1.08)}}.auth-drift{animation:auth-drift 14s ease-in-out infinite alternate}.auth-drift-slow{animation:auth-drift 22s ease-in-out -6s infinite alternate-reverse}@media (prefers-reduced-motion:reduce){.auth-drift,.auth-drift-slow{animation:none}}`}</style>
      <div className="flex flex-col px-6 py-6 sm:px-12 lg:py-8">
        <header className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-violet-600 text-white">
              <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3 17 12 5l9 12h-5.5L12 12l-3.5 5H3Z" />
              </svg>
            </span>
            <span className="text-sm font-semibold text-gray-100">{brand}</span>
          </span>
          <p className="text-sm text-gray-400">
            Have an account?{' '}
            <button type="button" onClick={onSignIn} className={`rounded font-medium text-violet-400 hover:text-violet-300 ${ring}`}>
              Sign in
            </button>
          </p>
        </header>

        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-start py-10 lg:justify-center">
          <div className="flex items-center gap-3" aria-label="Progress">
            <div className="flex gap-1" aria-hidden="true">
              <span className="h-1 w-8 rounded-full bg-violet-600" />
              <span className={`h-1 w-8 rounded-full transition-colors duration-300 ${step === 2 ? 'bg-violet-600' : 'bg-gray-700'}`} />
            </div>
            <p className="text-xs font-medium text-gray-400 tabular-nums">Step {step} of 2</p>
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-gray-100">{step === 2 ? 'Name your workspace' : 'Create your account'}</h1>
          <p className="mt-1.5 text-sm text-gray-400">{step === 2 ? `Account created for ${email.trim()}.` : 'Free for 14 days. No credit card required.'}</p>

          <div ref={stepsRef} className="mt-7 overflow-hidden transition-[height] duration-300 ease-out" style={{ height }}>
            {step === 1 ? (
              <form ref={paneRef} onSubmit={create} noValidate className={`transition duration-200 ease-out ${motion}`}>
                <div className="grid grid-cols-3 gap-2">
                  {PROVIDERS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setStatus(`Redirecting to ${p.name}`)
                        onProvider?.(p.name)
                      }}
                      aria-label={`Sign up with ${p.name}`}
                      className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-gray-700 bg-gray-900 text-sm font-medium text-gray-100 hover:bg-gray-800/60 ${ring}`}
                    >
                      <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d={p.d} />
                      </svg>
                      <span className="hidden sm:inline">{p.name}</span>
                    </button>
                  ))}
                </div>
                <div className="my-5 flex items-center gap-3 text-xs text-gray-400" role="separator">
                  <span className="h-px flex-1 bg-gray-700" />
                  or with email
                  <span className="h-px flex-1 bg-gray-700" />
                </div>

                <label htmlFor="su-name" className="block text-sm font-medium text-gray-100">
                  Full name
                </label>
                <input id="su-name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={`${input} px-3`} />
                <label htmlFor="su-email" className="mt-4 block text-sm font-medium text-gray-100">
                  Work email
                </label>
                <input id="su-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${input} px-3`} />
                <label htmlFor="su-pw" className="mt-4 block text-sm font-medium text-gray-100">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="su-pw"
                    type={reveal ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 12 characters"
                    aria-describedby="su-pw-rules"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${input} pr-16 pl-3`}
                  />
                  <button
                    type="button"
                    onClick={() => setReveal((v) => !v)}
                    aria-pressed={reveal}
                    aria-label={reveal ? 'Hide password' : 'Show password'}
                    className="absolute top-2.5 right-1 bottom-1 rounded-md px-2.5 text-xs font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
                  >
                    {reveal ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div className="mt-2.5 flex items-center gap-3">
                  <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden="true">
                    {[0, 1, 2, 3].map((i) => (
                      <span key={i} className={`h-1 rounded-full transition-colors duration-300 ${i < level ? LEVELS[level].bar : LEVELS[0].bar}`} />
                    ))}
                  </div>
                  <p className={`w-12 text-right text-xs font-medium ${LEVELS[level].text}`} aria-live="polite">
                    {LEVELS[level].label || ' '}
                  </p>
                </div>
                <ul id="su-pw-rules" className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-gray-400">
                  {RULES.map((r) => {
                    const ok = r.test.test(password)
                    return (
                      <li key={r.id} className={`flex items-center gap-1.5 ${ok ? 'text-gray-100' : ''}`}>
                        <span className={`flex size-3.5 items-center justify-center rounded-full border transition-colors ${ok ? 'border-green-600 bg-green-600 text-white' : 'border-gray-700'}`}>
                          {ok && (
                            <svg className="size-2.5" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                              <path d="m3.5 8.5 3 3 6-7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </span>
                        {r.label}
                        <span className="sr-only">{ok ? ' (met)' : ' (not met)'}</span>
                      </li>
                    )
                  })}
                </ul>
                <button type="submit" disabled={!canCreate || creating} className={`mt-6 ${primary}`}>
                  {creating && (
                    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".3" strokeWidth="3" />
                      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                    </svg>
                  )}
                  {creating ? 'Creating account…' : 'Create account'}
                </button>
              </form>
            ) : (
              <form ref={paneRef} onSubmit={finish} noValidate className={`transition duration-200 ease-out ${motion}`}>
                <label htmlFor="su-ws" className="block text-sm font-medium text-gray-100">
                  Workspace name
                </label>
                <input ref={wsRef} id="su-ws" type="text" placeholder="Acme Robotics" value={workspace} onChange={(e) => setWorkspace(e.target.value)} className={`${input} px-3`} />
                <p className="mt-1.5 truncate text-xs text-gray-400">
                  Your URL: <span className="font-mono text-gray-300">kestrel.app/{slug || 'your-team'}</span>
                </p>
                <p className="mt-5 text-sm font-medium text-gray-100" id="su-size-label">
                  Team size
                </p>
                <div className="mt-1.5 grid grid-cols-4 gap-1 rounded-lg bg-gray-800 p-1" role="radiogroup" aria-labelledby="su-size-label">
                  {SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={size === s}
                      onClick={() => setSize(s)}
                      className="h-8 rounded-md text-xs font-medium text-gray-400 tabular-nums aria-checked:bg-gray-700 aria-checked:text-gray-100 aria-checked:shadow-sm focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <button type="submit" disabled={!slug} className={`mt-6 ${primary}`}>
                  {opening ? `Opening kestrel.app/${slug}…` : 'Open my workspace'}
                </button>
                <button
                  type="button"
                  onClick={() => morph(1)}
                  className="mt-3 w-full rounded-lg py-1.5 text-sm text-gray-400 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
                >
                  Back to account details
                </button>
              </form>
            )}
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            {status}
          </p>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-gray-400">
          <p>
            By creating an account you agree to the{' '}
            <button type="button" className="underline decoration-gray-600 underline-offset-2 hover:text-gray-100">
              Terms
            </button>{' '}
            and{' '}
            <button type="button" className="underline decoration-gray-600 underline-offset-2 hover:text-gray-100">
              Privacy Policy
            </button>
            .
          </p>
          <p className="tabular-nums">&copy; 2026 {brand} Labs</p>
        </footer>
      </div>

      <aside className="relative order-first h-40 overflow-hidden bg-[#0b0919] lg:order-last lg:h-auto" aria-label={`What you get with ${brand}`}>
        <div className="auth-drift absolute -top-24 -left-16 size-[28rem] rounded-full bg-violet-600 opacity-50 blur-3xl" />
        <div className="auth-drift-slow absolute top-1/4 -right-24 size-[26rem] rounded-full bg-fuchsia-700 opacity-30 blur-3xl" />
        <div className="auth-drift absolute -bottom-32 left-1/4 size-[30rem] rounded-full bg-indigo-600 opacity-40 blur-3xl" />
        <div className="auth-drift-slow absolute top-1/2 left-0 size-64 rounded-full bg-violet-400 opacity-20 blur-3xl" />
        <svg className="absolute inset-0 size-full text-white/15" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <circle cx="170" cy="200" r="140" stroke="currentColor" strokeWidth="1" />
          <circle cx="170" cy="200" r="210" stroke="currentColor" strokeWidth="1" strokeOpacity=".55" />
          <rect x="360" y="90" width="170" height="170" rx="36" transform="rotate(14 445 175)" stroke="currentColor" strokeWidth="1" strokeOpacity=".8" />
          <path d="M-20 520 C 160 430, 340 600, 620 470" stroke="currentColor" strokeWidth="1" strokeOpacity=".7" />
          <g fill="currentColor">
            <circle cx="170" cy="60" r="3" />
            <circle cx="380" cy="200" r="3" />
            <circle cx="520" cy="320" r="2.5" />
          </g>
        </svg>
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 lg:p-12">
          <p className="text-lg leading-snug font-semibold tracking-tight text-white lg:hidden">Your team’s plans, docs and decisions, in one place.</p>
          <div className="hidden max-w-md rounded-2xl border border-white/10 bg-gray-950/70 p-6 shadow-sm lg:block">
            <p className="text-xs font-medium text-violet-300">Included in your 14-day trial</p>
            <p className="mt-1.5 text-xl leading-snug font-semibold tracking-tight text-gray-100">Everything your product team needs to ship on time.</p>
            <ul className="mt-5 flex flex-col gap-3.5 text-sm text-gray-300">
              {benefits.slice(0, 3).map((b, i) => (
                <li key={b.title} className="flex gap-3">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-violet-500/20 text-violet-300">
                    <svg className="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" clipRule="evenodd" d={BENEFIT_ICONS[i % BENEFIT_ICONS.length]} />
                    </svg>
                  </span>
                  <span>
                    <span className="font-medium text-gray-100">{b.title}</span> {b.body}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>
    </>
  )
  const content = defaultContent

  return (
    <div className={`grid min-h-[max(720px,100vh)] grid-rows-[auto_1fr] bg-gray-950 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-1 ${className}`}>
      {content}
    </div>
  )
}
