import { useEffect, useRef, type ReactNode } from 'react'

export type IconGlowCardItem = {
  /** An inline SVG. Its own stroke and fill colours are what the glow is made of. */
  icon: ReactNode
  title: string
  description: string
  meta?: string
  href?: string
}

export type IconGlowCardVariant1DarkProps = {
  eyebrow?: string
  title?: string
  description?: string
  items?: IconGlowCardItem[]
  /** Pixels outside a card at which its glow has fully faded. */
  reach?: number
  /** Milliseconds the glow trails the pointer by. */
  lag?: number
  className?: string
}

const ICON = { className: 'size-5', viewBox: '0 0 24 24', fill: 'none', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

const DEFAULT_ITEMS: IconGlowCardItem[] = [
  {
    icon: (
      <svg {...ICON}>
        <circle cx="12" cy="12" r="8.5" className="fill-amber-400/15 stroke-amber-400" />
        <path d="M12 7.25V12l3.25 2" className="stroke-rose-400" />
      </svg>
    ),
    title: 'Scheduled runs',
    description: 'Cron with retries, backfills and a calendar you can actually read.',
    meta: '412 runs today',
  },
  {
    icon: (
      <svg {...ICON}>
        <path d="M4 8.5h14.5M15 5l3.5 3.5L15 12" className="stroke-emerald-400" />
        <path d="M20 15.5H5.5M9 12l-3.5 3.5L9 19" className="stroke-cyan-400" />
      </svg>
    ),
    title: 'Live sync',
    description: 'Row-level changes streamed to every replica in under a second.',
    meta: '38 ms p95',
  },
  {
    icon: (
      <svg {...ICON}>
        <path d="M7 8v8" className="stroke-violet-400" />
        <circle cx="7" cy="5.5" r="2.5" className="fill-violet-400/15 stroke-violet-400" />
        <circle cx="7" cy="18.5" r="2.5" className="fill-violet-400/15 stroke-violet-400" />
        <path d="M17 10.5v.5a4 4 0 0 1-4 4H9.5" className="stroke-fuchsia-400" />
        <circle cx="17" cy="8" r="2.5" className="fill-fuchsia-400/15 stroke-fuchsia-400" />
      </svg>
    ),
    title: 'Branch previews',
    description: 'Every pull request gets its own database, its own URL and its own logs.',
    meta: '12 open',
  },
  {
    icon: (
      <svg {...ICON}>
        <path d="M12 3.25 5 6v5.5c0 4.2 2.8 7.6 7 9.25 4.2-1.65 7-5.05 7-9.25V6l-7-2.75Z" className="fill-sky-400/15 stroke-sky-400" />
        <path d="m9 12 2.25 2.25L15.25 10" className="stroke-indigo-400" />
      </svg>
    ),
    title: 'Audit trail',
    description: 'Who changed what and when, signed and searchable for 13 months.',
    meta: '1,204 events this week',
  },
  {
    icon: (
      <svg {...ICON}>
        <path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.75H5l1.5-1.75Z" className="fill-rose-400/15 stroke-rose-400" />
        <path d="M10 20.75a2.2 2.2 0 0 0 4 0" className="stroke-amber-300" />
      </svg>
    ),
    title: 'Usage alerts',
    description: 'Budgets that warn you at 80 percent, not after the invoice lands.',
    meta: '3 budgets active',
  },
  {
    icon: (
      <svg {...ICON}>
        <path d="M13 2.75 5.5 13.5H11l-1 7.75 7.5-10.75H12l1-7.75Z" className="fill-teal-400/25 stroke-lime-400" />
      </svg>
    ),
    title: 'Edge cache',
    description: 'Queries answered from 31 regions and purged the moment you write.',
    meta: '94% hit rate',
  },
]

// --x / --y: glow centre inside the card. --near: 0 (pointer far away) to 1 (pointer on the card).
const CSS = `
.igc-card{--x:40px;--y:40px;--near:0;--tint:currentColor}
.igc-halo,.igc-glow{position:absolute;pointer-events:none}
.igc-halo{top:40px;left:40px;width:9rem;height:9rem;margin:-4.5rem 0 0 -4.5rem;filter:url(#igc-blur-sm);opacity:calc(.42 + var(--near) * .2)}
.igc-glow{top:0;left:0;width:22rem;height:22rem;margin:-11rem 0 0 -11rem;filter:url(#igc-blur-lg);opacity:calc(var(--near) * .55);transform:translate3d(var(--x),var(--y),0);will-change:transform,opacity}
.igc-halo svg,.igc-glow svg{width:100%;height:100%}
.igc-halo svg *,.igc-glow svg *{stroke-width:3.5;fill-opacity:.9}
.igc-edge{position:absolute;inset:-1px;padding:1px;border-radius:inherit;pointer-events:none;opacity:var(--near);background:radial-gradient(15rem circle at calc(var(--x) + 1px) calc(var(--y) + 1px),var(--tint),transparent 70%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
@media (prefers-reduced-motion:reduce){.igc-halo,.igc-glow,.igc-edge{transition:opacity 200ms ease-out}.igc-card:hover,.igc-card:focus-visible{--near:.85}}
`

type Glow = { el: HTMLAnchorElement; x: number; y: number; tx: number; ty: number; near: number; tnear: number; focus: boolean }

/**
 * Copy-and-own Tailwind component. A grid of cards that each pick up a soft glow made from their
 * own icon: the icon is rendered twice more, blurred with feGaussianBlur, once as a halo behind
 * the icon tile and once as a large copy that trails the pointer. Neighbouring cards catch the
 * glow as the pointer nears them; keyboard focus gets the same glow; Reduce Motion keeps it still.
 */
export function IconGlowCardVariant1Dark({
  eyebrow = 'Platform',
  title = 'Six services, one deploy',
  description = 'Every project ships with the parts you would otherwise wire up in week three. Turn each one on from the dashboard or a single line of config.',
  items = DEFAULT_ITEMS,
  reach = 180,
  lag = 130,
  className,
}: IconGlowCardVariant1DarkProps) {
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const cards: Glow[] = Array.from(root.querySelectorAll<HTMLAnchorElement>('[data-glow-card]')).map((el) => {
      // The edge highlight takes its colour from the icon's first shape.
      const shape = el.querySelector('[data-glow-icon] svg > *')
      if (shape) el.style.setProperty('--tint', getComputedStyle(shape).stroke)
      return { el, x: 40, y: 40, tx: 40, ty: 40, near: 0, tnear: 0, focus: false }
    })
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let pointer: { x: number; y: number } | null = null
    let raf = 0
    let last = 0

    const frame = (now: number) => {
      const k = 1 - Math.exp(-Math.min(now - last, 64) / lag)
      let moving = false
      last = now
      for (const c of cards) {
        // Arriving: start under the pointer, do not fly in from the last position.
        if (c.near < 0.02 && c.tnear > 0) {
          c.x = c.tx
          c.y = c.ty
        }
        c.x += (c.tx - c.x) * k
        c.y += (c.ty - c.y) * k
        c.near += (c.tnear - c.near) * k
        if (Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) > 0.3 || Math.abs(c.tnear - c.near) > 0.004) moving = true
        c.el.style.setProperty('--x', `${c.x.toFixed(1)}px`)
        c.el.style.setProperty('--y', `${c.y.toFixed(1)}px`)
        c.el.style.setProperty('--near', c.near.toFixed(3))
      }
      raf = moving ? requestAnimationFrame(frame) : 0
    }
    const aim = () => {
      for (const c of cards) {
        if (c.focus) continue
        if (!pointer) {
          c.tnear = 0
          continue
        }
        const r = c.el.getBoundingClientRect()
        const dx = Math.max(r.left - pointer.x, 0, pointer.x - r.right)
        const dy = Math.max(r.top - pointer.y, 0, pointer.y - r.bottom)
        c.tx = pointer.x - r.left
        c.ty = pointer.y - r.top
        c.tnear = Math.max(0, 1 - Math.hypot(dx, dy) / reach)
      }
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }

    const onMove = (e: PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY }
      aim()
    }
    const onLeave = () => {
      pointer = null
      aim()
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') onLeave()
    }
    // Keyboard focus gets the same glow, parked just above the middle of the card.
    const onFocus = (e: FocusEvent) => {
      const c = cards.find((card) => card.el === e.target)
      if (!c || !c.el.matches(':focus-visible')) return
      c.focus = true
      c.tx = c.el.offsetWidth / 2
      c.ty = c.el.offsetHeight * 0.4
      c.tnear = 1
      aim()
    }
    const onBlur = (e: FocusEvent) => {
      const c = cards.find((card) => card.el === e.target)
      if (c) c.focus = false
      aim()
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    document.documentElement.addEventListener('pointerleave', onLeave)
    root.addEventListener('focusin', onFocus)
    root.addEventListener('focusout', onBlur)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      root.removeEventListener('focusin', onFocus)
      root.removeEventListener('focusout', onBlur)
    }
  }, [items, reach, lag])

  return (
    <section ref={rootRef} className={className} aria-label={title}>
      <style>{CSS}</style>
      <svg className="absolute size-0" aria-hidden="true" focusable="false">
        <defs>
          <filter id="igc-blur-sm" x="-60%" y="-60%" width="220%" height="220%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="18" />
          </filter>
          <filter id="igc-blur-lg" x="-60%" y="-60%" width="220%" height="220%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="44" />
          </filter>
        </defs>
      </svg>

      <header className="max-w-xl">
        <p className="font-mono text-xs text-gray-400">{eyebrow}</p>
        <h2 className="mt-2 text-2xl font-medium tracking-tight text-white sm:text-3xl">{title}</h2>
        <p className="mt-2 text-sm/6 text-gray-400">{description}</p>
      </header>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
        {items.map((item) => (
          <li key={item.title}>
            <a
              href={item.href ?? '#'}
              data-glow-card
              className="igc-card group relative isolate block h-full rounded-2xl border border-white/10 bg-gray-900 p-5 shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-950 focus-visible:outline-none"
            >
              {/* The glow is the icon itself, rendered twice more and blurred. */}
              <span className="absolute inset-0 -z-10 overflow-hidden rounded-[inherit]" aria-hidden="true">
                <span className="igc-halo">{item.icon}</span>
                <span className="igc-glow">{item.icon}</span>
              </span>
              <span className="igc-edge" aria-hidden="true" />
              <span className="flex items-start justify-between">
                <span
                  data-glow-icon
                  className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-gray-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.06)]"
                >
                  {item.icon}
                </span>
                <svg
                  className="size-4 text-gray-600 transition duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white group-focus-visible:text-white motion-reduce:transform-none"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 11 11 5M6 5h5v5" />
                </svg>
              </span>
              <span className="mt-9 block text-[15px] font-medium text-white">{item.title}</span>
              <span className="mt-1 block text-[13px]/5 text-gray-400">{item.description}</span>
              {item.meta ? <span className="mt-5 block font-mono text-xs text-gray-400 tabular-nums">{item.meta}</span> : null}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
