import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'

export type AuthProvider = 'Google' | 'Apple' | 'GitHub'

export type AuthSplitPageVariant1DarkProps = {
  brand?: string
  defaultEmail?: string
  /** Workspace name shown once the password step succeeds. */
  workspace?: string
  caption?: { eyebrow: string; title: string; body: string }
  /** Resolve to sign the user in; reject to show the password error. */
  onSignIn?: (email: string, password: string, remember: boolean) => Promise<void> | void
  onProvider?: (provider: AuthProvider) => void
  onSignUp?: () => void
  className?: string
}

type Step = 'email' | 'password'
type Phase = 'idle' | 'busy' | 'done'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const icons: Record<AuthProvider, string> = {
  Google:
    'M12.48 10.92v3.28h7.84c-.24 1.84-.85 3.19-1.79 4.13-1.15 1.15-2.93 2.4-6.05 2.4-4.83 0-8.6-3.89-8.6-8.72s3.77-8.72 8.6-8.72c2.6 0 4.51 1.03 5.91 2.35l2.31-2.31C18.75 1.44 16.13 0 12.48 0 5.87 0 .31 5.39.31 12s5.56 12 12.17 12c3.57 0 6.27-1.17 8.37-3.36 2.16-2.16 2.84-5.21 2.84-7.67 0-.76-.05-1.47-.17-2.05H12.48Z',
  Apple:
    'M12.15 6.9c-.95 0-2.42-1.08-3.96-1.04-2.04.03-3.91 1.18-4.96 3.01-2.12 3.68-.55 9.1 1.52 12.09 1.01 1.45 2.2 3.09 3.79 3.04 1.52-.07 2.09-.99 3.93-.99 1.83 0 2.35.99 3.96.95 1.64-.03 2.68-1.48 3.68-2.95 1.16-1.69 1.64-3.33 1.66-3.42-.04-.01-3.18-1.22-3.22-4.86-.03-3.04 2.48-4.49 2.6-4.56-1.43-2.09-3.62-2.32-4.39-2.38-2-.16-3.68 1.09-4.61 1.09Zm3.38-3.07c.84-1.01 1.4-2.43 1.25-3.83-1.21.05-2.66.8-3.53 1.82-.78.9-1.46 2.34-1.27 3.71 1.34.1 2.71-.69 3.55-1.7Z',
  GitHub:
    'M12 .3a12 12 0 0 0-3.8 23.38c.6.11.82-.26.82-.58v-2.04c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22v3.29c0 .32.21.69.82.57A12 12 0 0 0 12 .3Z',
}

const focusRing = 'focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none'
const inputBase =
  'block h-10 w-full rounded-lg border bg-gray-900 text-sm text-gray-100 placeholder:text-gray-500 focus:ring-2 focus:outline-none'
const inputOk = 'border-gray-700 focus:border-violet-400 focus:ring-violet-400/25'
const inputBad = 'border-red-400 focus:border-red-400 focus:ring-red-500/20'

export default function AuthSplitPageVariant1Dark({
  brand = 'Kestrel',
  defaultEmail = 'maya.lindqvist@alderhealth.com',
  workspace = 'Alder Health',
  caption = {
    eyebrow: 'New in Kestrel 4.3',
    title: 'Roadmaps that write their own changelog.',
    body: 'Ship a milestone and Kestrel drafts the release notes, tags the docs and tells the right customers.',
  },
  onSignIn,
  onProvider,
  onSignUp,
  className = '',
}: AuthSplitPageVariant1DarkProps) {
  const [step, setStep] = useState<Step>('email')
  const [leaving, setLeaving] = useState(false)
  const [entering, setEntering] = useState(false)
  const [height, setHeight] = useState<number | undefined>(undefined)
  const [email, setEmail] = useState(defaultEmail)
  const [password, setPassword] = useState('')
  const [reveal, setReveal] = useState(false)
  const [remember, setRemember] = useState(true)
  const [emailError, setEmailError] = useState(false)
  const [pwError, setPwError] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [busyProvider, setBusyProvider] = useState<AuthProvider | null>(null)
  const [status, setStatus] = useState('')
  const stepsRef = useRef<HTMLDivElement>(null)
  const paneRef = useRef<HTMLFormElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const pwRef = useRef<HTMLInputElement>(null)
  const dirRef = useRef(1)

  function morph(to: Step, dir: number) {
    dirRef.current = dir
    setHeight(stepsRef.current?.offsetHeight)
    setLeaving(true)
    window.setTimeout(() => {
      setLeaving(false)
      setEntering(true)
      setStep(to)
    }, 160)
  }

  useLayoutEffect(() => {
    if (!entering) return
    setHeight(paneRef.current?.offsetHeight)
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setEntering(false)))
    const t = window.setTimeout(() => setHeight(undefined), 320)
    ;(step === 'password' ? pwRef : emailRef).current?.focus()
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(t)
    }
  }, [entering, step])

  useEffect(() => {
    if (!busyProvider) return
    const t = window.setTimeout(() => setBusyProvider(null), 1600)
    return () => window.clearTimeout(t)
  }, [busyProvider])

  function submitEmail(e: FormEvent) {
    e.preventDefault()
    const bad = !EMAIL_RE.test(email.trim())
    setEmailError(bad)
    if (bad) return emailRef.current?.focus()
    morph('password', 1)
  }

  async function submitPassword(e: FormEvent) {
    e.preventDefault()
    const bad = password.length === 0
    setPwError(bad)
    if (bad) return pwRef.current?.focus()
    setPhase('busy')
    setStatus('Signing in')
    try {
      await Promise.all([onSignIn?.(email.trim(), password, remember), new Promise((r) => window.setTimeout(r, 1100))])
      setPhase('done')
      setStatus('Signed in')
    } catch {
      setPhase('idle')
      setPwError(true)
      setStatus('')
    }
  }

  function provider(name: AuthProvider) {
    setBusyProvider(name)
    setStatus(`Redirecting to ${name}…`)
    onProvider?.(name)
  }

  const offset = dirRef.current > 0 ? '-translate-x-4' : 'translate-x-4'
  const enterOffset = dirRef.current > 0 ? 'translate-x-4' : '-translate-x-4'
  const paneMotion = leaving ? `opacity-0 ${offset}` : entering ? `opacity-0 ${enterOffset}` : ''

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
            No account?{' '}
            <button type="button" onClick={onSignUp} className={`rounded font-medium text-violet-400 hover:text-violet-300 ${focusRing}`}>
              Sign up
            </button>
          </p>
        </header>

        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-start py-10 lg:justify-center">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-100">Welcome back</h1>
          <p className="mt-1.5 text-sm text-gray-400">
            {step === 'email' ? `Sign in to your ${brand} workspace.` : 'Enter the password for your account.'}
          </p>

          <div ref={stepsRef} className="mt-8 overflow-hidden transition-[height] duration-300 ease-out" style={{ height }}>
            {step === 'email' ? (
              <form ref={paneRef} onSubmit={submitEmail} noValidate className={`transition duration-200 ease-out ${paneMotion}`}>
                <label htmlFor="auth-email" className="block text-sm font-medium text-gray-100">
                  Work email
                </label>
                <input
                  ref={emailRef}
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={emailError}
                  aria-describedby="auth-email-error"
                  className={`mt-1.5 px-3 ${inputBase} ${emailError ? inputBad : inputOk}`}
                />
                {emailError && (
                  <p id="auth-email-error" className="mt-1.5 text-xs text-red-400">
                    Enter a valid work email, like you@company.com.
                  </p>
                )}
                <button type="submit" className={`mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-violet-600 text-sm font-medium text-white shadow-sm hover:bg-violet-500 ${focusRing}`}>
                  Continue
                  <svg className="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.64l-4.22-3.97a.75.75 0 0 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.1l-5.5 5.25a.75.75 0 1 1-1.04-1.1l4.22-3.95H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" />
                  </svg>
                </button>

                <div className="my-6 flex items-center gap-3 text-xs text-gray-400" role="separator">
                  <span className="h-px flex-1 bg-gray-700" />
                  or
                  <span className="h-px flex-1 bg-gray-700" />
                </div>

                <div className="flex flex-col gap-2.5">
                  {(['Google', 'Apple', 'GitHub'] as AuthProvider[]).map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => provider(name)}
                      aria-busy={busyProvider === name || undefined}
                      className={`inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-lg border border-gray-700 bg-gray-900 text-sm font-medium text-gray-100 hover:bg-gray-800/60 ${focusRing}`}
                    >
                      <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d={icons[name]} />
                      </svg>
                      <span>{busyProvider === name ? `Redirecting to ${name}…` : `Continue with ${name}`}</span>
                    </button>
                  ))}
                </div>
              </form>
            ) : (
              <form ref={paneRef} onSubmit={submitPassword} noValidate className={`transition duration-200 ease-out ${paneMotion}`}>
                <button
                  type="button"
                  onClick={() => morph('email', -1)}
                  className="-ml-1 inline-flex max-w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-sm text-gray-400 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
                >
                  <svg className="size-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" d="M17 10a.75.75 0 0 1-.75.75H5.61l4.22 3.97a.75.75 0 1 1-1.04 1.08l-5.5-5.25a.75.75 0 0 1 0-1.1l5.5-5.25a.75.75 0 1 1 1.04 1.1L5.61 9.25h10.64A.75.75 0 0 1 17 10Z" clipRule="evenodd" />
                  </svg>
                  <span className="truncate font-medium text-gray-100">{email.trim()}</span>
                  <span className="text-violet-400">Change</span>
                </button>
                <div className="mt-5 flex items-baseline justify-between">
                  <label htmlFor="auth-pw" className="text-sm font-medium text-gray-100">
                    Password
                  </label>
                  <button type="button" className="rounded text-xs font-medium text-violet-400 hover:text-violet-300 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none">
                    Forgot password?
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <input
                    ref={pwRef}
                    id="auth-pw"
                    type={reveal ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={pwError}
                    aria-describedby="auth-pw-error"
                    className={`pr-16 pl-3 ${inputBase} ${pwError ? inputBad : inputOk}`}
                  />
                  <button
                    type="button"
                    onClick={() => setReveal((v) => !v)}
                    aria-pressed={reveal}
                    aria-label={reveal ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-1 right-1 rounded-md px-2.5 text-xs font-medium text-gray-400 hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none"
                  >
                    {reveal ? 'Hide' : 'Show'}
                  </button>
                </div>
                {pwError && (
                  <p id="auth-pw-error" className="mt-1.5 text-xs text-red-400">
                    Enter your password to continue.
                  </p>
                )}
                <label className="mt-4 flex items-center gap-2 text-sm text-gray-300">
                  <span className="relative flex size-4 shrink-0">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="peer size-4 appearance-none rounded border border-gray-700 bg-gray-900 checked:border-violet-600 checked:bg-violet-600 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none"
                    />
                    <svg className="pointer-events-none absolute inset-0 hidden size-4 text-white peer-checked:block" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="m4 8.2 2.6 2.6L12 5.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  Keep me signed in for 30 days
                </label>
                <button
                  type="submit"
                  aria-busy={phase === 'busy' || undefined}
                  className={`mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-violet-600 text-sm font-medium text-white shadow-sm hover:bg-violet-500 aria-busy:cursor-wait aria-busy:opacity-80 ${focusRing}`}
                >
                  {phase === 'busy' && (
                    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".3" strokeWidth="3" />
                      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                    </svg>
                  )}
                  {phase === 'done' && (
                    <svg className="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.58l7.3-7.3a1 1 0 0 1 1.4 0Z" clipRule="evenodd" />
                    </svg>
                  )}
                  <span>{phase === 'busy' ? 'Signing in…' : phase === 'done' ? `Signed in. Opening ${workspace}…` : 'Sign in'}</span>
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
            By continuing you agree to the{' '}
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

      <aside className="relative order-first h-40 overflow-hidden bg-[#0b0919] lg:order-last lg:h-auto" aria-label={caption.eyebrow}>
        <div className="auth-drift absolute -top-24 -left-16 size-[28rem] rounded-full bg-violet-600 opacity-50 blur-3xl" />
        <div className="auth-drift-slow absolute top-1/4 -right-24 size-[26rem] rounded-full bg-fuchsia-700 opacity-30 blur-3xl" />
        <div className="auth-drift absolute -bottom-32 left-1/4 size-[30rem] rounded-full bg-indigo-600 opacity-40 blur-3xl" />
        <div className="auth-drift-slow absolute top-1/2 left-0 size-64 rounded-full bg-violet-400 opacity-20 blur-3xl" />
        <svg className="absolute inset-0 size-full text-white/15" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <circle cx="430" cy="250" r="150" stroke="currentColor" strokeWidth="1" />
          <circle cx="430" cy="250" r="220" stroke="currentColor" strokeWidth="1" strokeOpacity=".6" />
          <circle cx="430" cy="250" r="300" stroke="currentColor" strokeWidth="1" strokeOpacity=".35" />
          <rect x="90" y="420" width="190" height="190" rx="40" transform="rotate(-12 185 515)" stroke="currentColor" strokeWidth="1" strokeOpacity=".8" />
          <path d="M-20 700 C 140 600, 300 760, 620 560" stroke="currentColor" strokeWidth="1" strokeOpacity=".7" />
          <g fill="currentColor">
            <circle cx="430" cy="100" r="3" />
            <circle cx="580" cy="250" r="3" />
            <circle cx="300" cy="320" r="3" />
            <circle cx="185" cy="400" r="2.5" />
          </g>
        </svg>
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 lg:p-12">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-violet-200 ring-1 ring-white/15 ring-inset">
            <span className="size-1.5 rounded-full bg-violet-400" />
            {caption.eyebrow}
          </p>
          <p className="mt-3 max-w-md text-lg leading-snug font-semibold tracking-tight text-white lg:text-2xl">{caption.title}</p>
          <p className="mt-2 hidden max-w-sm text-sm text-violet-100/80 lg:block">{caption.body}</p>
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
