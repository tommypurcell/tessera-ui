import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

export type TiltSheenCard = {
  name: string
  price: string
  period?: string
  chip: string
  description: string
  features: string[]
  action: string
  href?: string
  icon: ReactNode
  /** The filled brand-violet card. Use it on one card per row. */
  featured?: boolean
}

export type TiltSheenCardsVariant1DarkProps = {
  eyebrow?: string
  title?: string
  description?: string
  cards?: TiltSheenCard[]
  /** Degrees of tilt at the card's edge. */
  maxTilt?: number
  /** Milliseconds of inertia: the card trails the pointer, then settles. */
  lag?: number
  className?: string
}

const ICON = { className: 'size-5', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinejoin: 'round', 'aria-hidden': true } as const

const DEFAULT_CARDS: TiltSheenCard[] = [
  {
    name: 'Starter',
    price: '$0',
    chip: 'Free forever',
    description: 'For side projects and trying things out.',
    features: ['3 projects', '1 seat', 'Community support'],
    action: 'Start for free',
    icon: (
      <svg {...ICON}>
        <rect x="6.5" y="6.5" width="11" height="11" rx="2.5" />
      </svg>
    ),
  },
  {
    name: 'Studio',
    price: '$24',
    chip: 'Most popular',
    description: 'For small teams shipping real products.',
    features: ['Unlimited projects', '5 seats and custom domains', 'Replies within one working day'],
    action: 'Start a 14-day trial',
    featured: true,
    icon: (
      <svg {...ICON}>
        <rect x="4.5" y="9.5" width="10" height="10" rx="2.5" />
        <path d="M9.5 6.5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Scale',
    price: '$79',
    chip: 'For organisations',
    description: 'For companies with audits to pass.',
    features: ['Unlimited seats', 'Single sign-on and audit log', '99.99% uptime commitment'],
    action: 'Talk to us',
    icon: (
      <svg {...ICON}>
        <rect x="4.5" y="4.5" width="6.5" height="6.5" rx="1.75" />
        <rect x="13" y="4.5" width="6.5" height="6.5" rx="1.75" />
        <rect x="4.5" y="13" width="6.5" height="6.5" rx="1.75" />
        <rect x="13" y="13" width="6.5" height="6.5" rx="1.75" />
      </svg>
    ),
  },
]

// --rx / --ry: tilt in degrees. --mx / --my: where the light lands. --lift: 0 at rest, 1 while tilted.
// Content sits on three planes (d1 to d3) that separate as the card lifts, which gives the parallax.
const CSS = `
.tsc-scene{perspective:1000px}
.tsc-card{--rx:0;--ry:0;--mx:28%;--my:18%;--lift:0;transform:rotateX(calc(var(--rx) * 1deg)) rotateY(calc(var(--ry) * 1deg));transform-style:preserve-3d;box-shadow:0 calc(1px + var(--lift) * 22px) calc(2px + var(--lift) * 44px) calc(var(--lift) * -12px) var(--shade);will-change:transform}
.tsc-d1{transform:translateZ(calc(var(--lift) * 16px))}
.tsc-d2{transform:translateZ(calc(var(--lift) * 34px))}
.tsc-d3{transform:translateZ(calc(var(--lift) * 56px))}
.tsc-sheen{position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:calc(.55 + var(--lift) * .45);background:radial-gradient(20rem circle at var(--mx) var(--my),var(--sheen),transparent 55%),linear-gradient(115deg,transparent 38%,var(--glint) 50%,transparent 62%) var(--mx) 0 / 260% 100% no-repeat}
`

const PLAIN_DARK = { '--sheen': 'rgb(167 139 250 / 0.2)', '--glint': 'rgb(255 255 255 / 0.05)', '--shade': 'rgb(0 0 0 / 0.75)' } as CSSProperties
const FEATURED_DARK = { '--sheen': 'rgb(255 255 255 / 0.3)', '--glint': 'rgb(255 255 255 / 0.14)', '--shade': 'rgb(91 33 182 / 0.6)' } as CSSProperties

type Pose = { rx: number; ry: number; mx: number; my: number; lift: number }
const REST: Pose = { rx: 0, ry: 0, mx: 28, my: 18, lift: 0 }
const FOCUS: Pose = { rx: 4, ry: -6, mx: 70, my: 22, lift: 1 }
const KEYS = ['rx', 'ry', 'mx', 'my', 'lift'] as const

/**
 * Copy-and-own Tailwind component. A row of plan cards that tilt in 3D toward the pointer with
 * eased inertia, a specular sheen that follows the light, and content on three depth planes that
 * separate as the card lifts. Keyboard focus on a card's action gives it a fixed pose; Reduce
 * Motion keeps the cards flat with the resting sheen.
 */
export function TiltSheenCardsVariant1Dark({
  eyebrow = 'Pricing',
  title = 'Pick a plan, change it any time',
  description = 'Every plan includes the full editor. You pay for seats and scale, never for features you already use.',
  cards = DEFAULT_CARDS,
  maxTilt = 9,
  lag = 110,
  className,
}: TiltSheenCardsVariant1DarkProps) {
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cleanups = Array.from(root.querySelectorAll<HTMLElement>('[data-tilt-scene]')).map((scene) => {
      const card = scene.querySelector<HTMLElement>('[data-tilt-card]')
      const action = scene.querySelector<HTMLElement>('[data-tilt-action]')
      if (!card) return () => {}
      const cur: Pose = { ...REST }
      let to: Pose = REST
      let raf = 0
      let last = 0
      let pointing = false

      const frame = (now: number) => {
        const k = 1 - Math.exp(-Math.min(now - last, 64) / lag)
        let moving = false
        last = now
        for (const key of KEYS) {
          cur[key] += (to[key] - cur[key]) * k
          if (Math.abs(to[key] - cur[key]) > 0.01) moving = true
        }
        card.style.setProperty('--rx', cur.rx.toFixed(2))
        card.style.setProperty('--ry', cur.ry.toFixed(2))
        card.style.setProperty('--mx', `${cur.mx.toFixed(1)}%`)
        card.style.setProperty('--my', `${cur.my.toFixed(1)}%`)
        card.style.setProperty('--lift', cur.lift.toFixed(3))
        raf = moving ? requestAnimationFrame(frame) : 0
      }
      const aim = (next: Pose) => {
        to = next
        if (raf) return
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
      // The scene (not the tilting card) listens, so the hit area never moves under the pointer.
      const onMove = (e: PointerEvent) => {
        const r = scene.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width
        const y = (e.clientY - r.top) / r.height
        pointing = true
        aim({ rx: (0.5 - y) * 2 * maxTilt, ry: (x - 0.5) * 2 * maxTilt, mx: x * 100, my: y * 100, lift: 1 })
      }
      const onLeave = () => {
        pointing = false
        aim(REST)
      }
      // Keyboard focus on the card's action gives it a fixed three-quarter pose.
      const onFocus = () => {
        if (action?.matches(':focus-visible')) aim(FOCUS)
      }
      const onBlur = () => {
        if (!pointing) aim(REST)
      }
      scene.addEventListener('pointermove', onMove)
      scene.addEventListener('pointerleave', onLeave)
      scene.addEventListener('pointercancel', onLeave)
      action?.addEventListener('focus', onFocus)
      action?.addEventListener('blur', onBlur)
      return () => {
        cancelAnimationFrame(raf)
        scene.removeEventListener('pointermove', onMove)
        scene.removeEventListener('pointerleave', onLeave)
        scene.removeEventListener('pointercancel', onLeave)
        action?.removeEventListener('focus', onFocus)
        action?.removeEventListener('blur', onBlur)
      }
    })
    return () => cleanups.forEach((cleanup) => cleanup())
  }, [cards, maxTilt, lag])

  return (
    <section ref={rootRef} className={className} aria-label={title}>
      <style>{CSS}</style>
      <header className="max-w-xl">
        <p className="font-mono text-xs text-violet-400">{eyebrow}</p>
        <h2 className="mt-2 text-2xl font-medium tracking-tight text-white sm:text-3xl">{title}</h2>
        <p className="mt-2 text-sm/6 text-gray-400">{description}</p>
      </header>

      <ul className="mt-8 grid gap-5 md:grid-cols-3" role="list">
        {cards.map((card) => {
          const f = card.featured
          return (
            <li key={card.name} data-tilt-scene className="tsc-scene">
              <article
                data-tilt-card
                style={f ? FEATURED_DARK : PLAIN_DARK}
                className={`tsc-card relative flex h-full flex-col rounded-3xl border p-6 ${
                  f ? 'border-violet-500 bg-linear-to-b from-violet-600 to-violet-700' : 'border-white/10 bg-gray-900'
                }`}
              >
                <span className="tsc-sheen" aria-hidden="true" />
                <div className="tsc-d3 flex items-start justify-between">
                  <span
                    className={`flex size-11 items-center justify-center rounded-xl ring-1 ring-inset ${
                      f ? 'bg-white/15 text-white ring-white/25' : 'bg-violet-500/15 text-violet-300 ring-violet-400/25'
                    }`}
                  >
                    {card.icon}
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${f ? 'bg-white text-violet-700' : 'bg-white/10 text-gray-300'}`}>
                    {card.chip}
                  </span>
                </div>
                <h3 className={`tsc-d2 mt-7 text-sm font-medium ${f ? 'text-violet-100' : 'text-gray-400'}`}>{card.name}</h3>
                <p className={`tsc-d2 mt-1 flex items-baseline gap-1.5 ${f ? 'text-white' : 'text-white'}`}>
                  <span className="text-4xl font-medium tracking-tight tabular-nums">{card.price}</span>
                  <span className={`text-sm ${f ? 'text-violet-200' : 'text-gray-400'}`}>{card.period ?? '/ month'}</span>
                </p>
                <p className={`tsc-d1 mt-3 text-sm/6 ${f ? 'text-violet-100' : 'text-gray-400'}`}>{card.description}</p>
                <ul className={`tsc-d1 mt-5 grow space-y-2.5 text-sm ${f ? 'text-white' : 'text-gray-300'}`} role="list">
                  {card.features.map((feature) => (
                    <li key={feature} className="flex gap-2.5">
                      <svg
                        className={`mt-0.5 size-4 shrink-0 ${f ? 'text-violet-200' : 'text-violet-400'}`}
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m3.5 8.5 3 3 6-6.5" />
                      </svg>
                      {feature}
                    </li>
                  ))}
                </ul>
                <a
                  href={card.href ?? '#'}
                  data-tilt-action
                  className={`tsc-d2 mt-7 inline-flex h-10 items-center justify-center rounded-full px-5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    f
                      ? 'bg-white text-violet-700 hover:bg-violet-50 focus-visible:outline-white'
                      : 'bg-white text-gray-950 hover:bg-gray-200 focus-visible:outline-violet-400'
                  }`}
                >
                  {card.action}
                </a>
              </article>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
