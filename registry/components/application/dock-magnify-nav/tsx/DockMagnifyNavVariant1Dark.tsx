import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'

export type DockMagnifyNavItem = {
  id: string
  label: string
  /** An inline SVG that draws with currentColor; it is sized by the dock. */
  icon: ReactNode
  description?: string
  /** Draws a hairline divider before this item. */
  separated?: boolean
}

export type DockMagnifyNavVariant1DarkProps = {
  items?: DockMagnifyNavItem[]
  defaultActiveId?: string
  onSelect?: (id: string) => void
  /** Tile size in px at rest and directly under the pointer. */
  baseSize?: number
  maxSize?: number
  /** Px either side of the pointer that still swells. */
  range?: number
  className?: string
}

const ICON = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

const DEFAULT_ITEMS: DockMagnifyNavItem[] = [
  {
    id: 'home',
    label: 'Home',
    description: 'Everything that changed since you were last here.',
    icon: (
      <svg {...ICON}>
        <path d="M4.5 10.5 12 4l7.5 6.5V19a1 1 0 0 1-1 1h-4.25v-5.5h-4.5V20H5.5a1 1 0 0 1-1-1v-8.5Z" />
      </svg>
    ),
  },
  {
    id: 'search',
    label: 'Search',
    description: 'Find any file, person or decision in a few keystrokes.',
    icon: (
      <svg {...ICON}>
        <circle cx="10.5" cy="10.5" r="6" />
        <path d="m15 15 4.5 4.5" />
      </svg>
    ),
  },
  {
    id: 'inbox',
    label: 'Inbox',
    description: 'Four threads need a reply, two of them from this morning.',
    icon: (
      <svg {...ICON}>
        <path d="M4 13.5 6.2 5.7a1 1 0 0 1 1-.7h9.6a1 1 0 0 1 1 .7L20 13.5V18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4.5Z" />
        <path d="M4 13.5h4.5l1 2h5l1-2H20" />
      </svg>
    ),
  },
  {
    id: 'calendar',
    label: 'Calendar',
    description: 'Three meetings today and a clear afternoon on Thursday.',
    icon: (
      <svg {...ICON}>
        <rect x="4.5" y="5.5" width="15" height="14" rx="2" />
        <path d="M4.5 10h15M8.5 3.5v4M15.5 3.5v4" />
      </svg>
    ),
  },
  {
    id: 'files',
    label: 'Files',
    description: '128 documents across six shared folders.',
    icon: (
      <svg {...ICON}>
        <path d="M4 7a1 1 0 0 1 1-1h4.2l2 2.2H19a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7Z" />
      </svg>
    ),
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Members, billing and the keys your integrations use.',
    separated: true,
    icon: (
      <svg {...ICON}>
        <path d="M5 8h9M18 8h1M5 16h1M10 16h9" />
        <circle cx="16" cy="8" r="2" />
        <circle cx="8" cy="16" r="2" />
      </svg>
    ),
  },
]

// --s is the tile's size in px; the effect eases it between baseSize and maxSize.
const CSS = `
.dmn-tile{width:var(--s);height:var(--s);border-radius:calc(var(--s) * .3)}
.dmn-tile svg{width:calc(var(--s) * .46);height:calc(var(--s) * .46)}
`
const LAG = 70 // ms of easing so the dock never snaps

/**
 * Copy-and-own Tailwind component. A floating icon dock whose tiles swell under the pointer with a
 * cosine falloff to their neighbours, with tooltip labels and an active dot. Arrow keys walk the
 * dock and keyboard focus swells it the same way; touch and Reduce Motion get plain 44 px targets.
 */
export function DockMagnifyNavVariant1Dark({
  items = DEFAULT_ITEMS,
  defaultActiveId = 'inbox',
  onSelect,
  baseSize = 44,
  maxSize = 76,
  range = 140,
  className,
}: DockMagnifyNavVariant1DarkProps) {
  const [activeId, setActiveId] = useState(defaultActiveId)
  const zoneRef = useRef<HTMLDivElement>(null)
  const dockRef = useRef<HTMLElement>(null)
  const active = items.find((item) => item.id === activeId) ?? items[0]

  useEffect(() => {
    const zone = zoneRef.current
    const dock = dockRef.current
    if (!zone || !dock || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const els = Array.from(dock.querySelectorAll<HTMLButtonElement>('[data-dock-item]'))
    const tips = els.map((el) => el.querySelector<HTMLElement>('[data-dock-tip]'))
    const size = els.map(() => baseSize)
    let centres: number[] = []
    let pointerX: number | null = null
    let focusX: number | null = null
    let raf = 0
    let last = 0

    // Tile centres at rest, measured from the middle of the dock (which stays centred as it grows).
    const measure = () => {
      const mid = dock.offsetWidth / 2
      centres = els.map((el) => el.offsetLeft + el.offsetWidth / 2 - mid)
    }
    const frame = (now: number) => {
      const k = 1 - Math.exp(-Math.min(now - last, 64) / LAG)
      const x = focusX ?? pointerX
      let moving = false
      let nearest = -1
      last = now
      els.forEach((el, i) => {
        const t = x === null ? 0 : Math.max(0, 1 - Math.abs(x - centres[i]) / range)
        const target = baseSize + (maxSize - baseSize) * (0.5 - 0.5 * Math.cos(Math.PI * t)) // cosine falloff
        size[i] += (target - size[i]) * k
        if (Math.abs(target - size[i]) > 0.1) moving = true
        el.style.setProperty('--s', `${size[i].toFixed(2)}px`)
        if (x !== null && (nearest < 0 || Math.abs(x - centres[i]) < Math.abs(x - centres[nearest]))) nearest = i
      })
      tips.forEach((tip, i) => {
        if (tip) tip.style.opacity = x !== null && i === nearest && Math.abs(x - centres[i]) < baseSize * 0.7 ? '1' : '0'
      })
      raf = moving ? requestAnimationFrame(frame) : 0
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    // Touch gets plain targets: magnification is for pointers that can hover.
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const r = dock.getBoundingClientRect()
      pointerX = e.clientX - (r.left + r.width / 2)
      wake()
    }
    const onLeave = () => {
      pointerX = null
      wake()
    }
    // Keyboard focus swells the dock around the focused item, exactly like the pointer does.
    const onFocus = (e: FocusEvent) => {
      const i = els.indexOf(e.target as HTMLButtonElement)
      if (i < 0 || !els[i].matches(':focus-visible')) return
      focusX = centres[i]
      wake()
    }
    const onBlur = () => {
      focusX = null
      wake()
    }
    const onResize = () => {
      if (pointerX === null && focusX === null) measure()
    }

    measure()
    zone.addEventListener('pointermove', onMove)
    zone.addEventListener('pointerleave', onLeave)
    dock.addEventListener('focusin', onFocus)
    dock.addEventListener('focusout', onBlur)
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(raf)
      zone.removeEventListener('pointermove', onMove)
      zone.removeEventListener('pointerleave', onLeave)
      dock.removeEventListener('focusin', onFocus)
      dock.removeEventListener('focusout', onBlur)
      window.removeEventListener('resize', onResize)
    }
  }, [items, baseSize, maxSize, range])

  // Arrow keys walk the dock (roving tabindex); Home and End jump to the ends.
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: items.length - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    dockRef.current?.querySelectorAll<HTMLButtonElement>('[data-dock-item]')[(to + items.length) % items.length]?.focus()
  }

  return (
    <section
      className={`relative flex h-[380px] flex-col overflow-hidden rounded-3xl border border-white/10 bg-gray-900 bg-[radial-gradient(var(--color-gray-800)_1px,transparent_1px)] bg-size-[20px_20px] ${className ?? ''}`}
      aria-label="Workspace"
    >
      <style>{CSS}</style>
      <div className="px-6 pt-8 text-center sm:pt-10" aria-live="polite">
        <p className="font-mono text-xs text-gray-400">Workspace / {active.label}</p>
        <h2 className="mt-3 text-3xl font-medium tracking-tight text-white sm:text-4xl">{active.label}</h2>
        {active.description ? <p className="mx-auto mt-2 max-w-xs text-sm/6 text-gray-400">{active.description}</p> : null}
      </div>

      <div ref={zoneRef} className="absolute inset-x-0 bottom-0 flex justify-center px-2 pt-12 pb-5">
        <nav
          ref={dockRef}
          className="relative flex h-[62px] items-end gap-1.5 rounded-[22px] border border-white/10 bg-gray-800/80 px-2.5 pb-[9px] shadow-[0_8px_30px_rgb(0_0_0/0.45)] backdrop-blur-md sm:gap-2"
          aria-label="Workspace sections"
          role="toolbar"
          aria-orientation="horizontal"
        >
          {items.map((item, i) => (
            <span key={item.id} className="contents">
              {item.separated ? <span className="mx-0.5 mb-1.5 h-8 w-px shrink-0 bg-white/10" aria-hidden="true" /> : null}
              <button
                type="button"
                data-dock-item
                aria-label={item.label}
                aria-current={item.id === active.id ? 'page' : undefined}
                tabIndex={item.id === active.id ? 0 : -1}
                onClick={() => {
                  setActiveId(item.id)
                  onSelect?.(item.id)
                }}
                onKeyDown={(e) => onKeyDown(e, i)}
                style={{ '--s': `${baseSize}px` } as CSSProperties}
                className="group relative flex shrink-0 flex-col items-center focus-visible:outline-none"
              >
                <span
                  data-dock-tip
                  className="pointer-events-none absolute bottom-full mb-2.5 rounded-md bg-white px-2 py-1 text-xs font-medium whitespace-nowrap text-gray-950 opacity-0 transition-opacity duration-150 motion-reduce:group-hover:opacity-100 motion-reduce:group-focus-visible:opacity-100"
                  aria-hidden="true"
                >
                  {item.label}
                </span>
                <span className="dmn-tile flex items-center justify-center border border-white/10 bg-gray-700 text-gray-200 shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] group-hover:text-violet-300 group-focus-visible:ring-2 group-focus-visible:ring-violet-400 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-gray-800 group-aria-[current=page]:border-violet-500 group-aria-[current=page]:bg-violet-600 group-aria-[current=page]:text-white">
                  {item.icon}
                </span>
                <span
                  className="absolute -bottom-[6px] size-1 scale-0 rounded-full bg-violet-400 transition-transform duration-200 group-aria-[current=page]:scale-100"
                  aria-hidden="true"
                />
              </button>
            </span>
          ))}
        </nav>
      </div>
    </section>
  )
}
