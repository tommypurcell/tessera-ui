'use client'

/*
 * Liquid glass nav, ported from Redline's landing nav (https://useredline.online,
 * Tommy Purcell's own code) into Tessera UI. Copy-and-own; no dependencies.
 *
 * Refraction: an inline SVG filter (feImage ramps -> feDisplacementMap, unique id
 * per instance) is applied with `filter: url()` to a backdrop-filtered ::before
 * layer. Chromium renders the bend; Safari and Firefox fall back to a frosted
 * `backdrop-filter: blur(14px) saturate(170%)` with the same sheen and rim.
 */
import {
  useId,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

const toSvgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`

// Two grayscale ramps form the displacement map. Neutral gray (128) leaves the
// centre still; the edge values pull nearby page pixels through the curved glass
// so the left, right and lower rims visibly refract.
const REFRACTION_X_MAP = toSvgDataUri(`
  <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">
    <defs>
    <linearGradient id="x" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="rgb(0,0,0)"/>
    <stop offset="0.018" stop-color="rgb(70,70,70)"/>
    <stop offset="0.04" stop-color="rgb(112,112,112)"/>
    <stop offset="0.07" stop-color="rgb(128,128,128)"/>
    <stop offset="0.93" stop-color="rgb(128,128,128)"/>
    <stop offset="0.96" stop-color="rgb(144,144,144)"/>
    <stop offset="0.982" stop-color="rgb(190,190,190)"/>
    <stop offset="1" stop-color="rgb(255,255,255)"/>
    </linearGradient>
    </defs>
    <rect width="100" height="100" fill="url(#x)"/>
    </svg>
`)

const REFRACTION_Y_MAP = toSvgDataUri(`
  <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">
    <defs>
    <linearGradient id="y" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="rgb(128,128,128)"/>
    <stop offset="0.12" stop-color="rgb(128,128,128)"/>
    <stop offset="0.32" stop-color="rgb(132,132,132)"/>
    <stop offset="0.54" stop-color="rgb(148,148,148)"/>
    <stop offset="0.76" stop-color="rgb(190,190,190)"/>
    <stop offset="1" stop-color="rgb(255,255,255)"/>
    </linearGradient>
    </defs>
    <rect width="100" height="100" fill="url(#y)"/>
    </svg>
`)

const GLASS_CSS = `
/* Liquid glass surface (ported from Redline's landing nav).
   ::before = the lens: backdrop blur + saturate, bent by an SVG displacement map.
   ::after  = the sheen band and the opposing edge tones that make it read as curved.
   Without data-refraction="on" (Safari, Firefox, no JS) it falls back to a
   frosted blur with the same sheen, rim and shadow. */
.lgn-glass {
  --lgn-tint: rgb(255 255 255 / 0.05);
  --lgn-fallback-tint: rgb(255 255 255 / 0.5);
  --lgn-sheen: rgb(255 255 255 / 0.3);
  --lgn-sheen-soft: rgb(255 255 255 / 0.18);
  --lgn-shade: rgb(14 14 15 / 0.08);
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background-color: transparent;
  border-color: rgb(255 255 255 / 0.65);
  box-shadow:
    0 12px 40px -14px rgb(14 14 15 / 0.18),
    inset 0 1px 0 0 rgb(255 255 255 / 0.75),
    inset 0 -1px 0 0 rgb(14 14 15 / 0.05);
  animation: lgn-enter 560ms cubic-bezier(0.16, 1, 0.3, 1) both;
}
.lgn-glass[data-appearance="dark"] {
  --lgn-tint: rgb(14 14 15 / 0.03);
  --lgn-fallback-tint: rgb(21 21 22 / 0.5);
  --lgn-sheen: rgb(255 255 255 / 0.22);
  --lgn-sheen-soft: rgb(161 161 162 / 0.08);
  border-color: rgb(255 255 255 / 0.18);
  box-shadow:
    0 12px 40px -12px rgb(0 0 0 / 0.4),
    inset 0 1px 0 0 rgb(255 255 255 / 0.28),
    inset 0 -1px 0 0 rgb(0 0 0 / 0.08);
}
.lgn-glass[data-placement="bottom"] {
  animation-name: lgn-enter-up;
}
.lgn-glass > * {
  position: relative;
  z-index: 2;
  animation: lgn-fade 420ms ease-out 80ms both;
}
.lgn-glass::before,
.lgn-glass::after {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  content: "";
  pointer-events: none;
}
.lgn-glass::before {
  z-index: 0;
  background: var(--lgn-fallback-tint);
  -webkit-backdrop-filter: blur(14px) saturate(170%);
  backdrop-filter: blur(14px) saturate(170%);
  animation: lgn-fade 320ms ease-out 120ms both;
}
.lgn-glass[data-refraction="on"]::before {
  background: var(--lgn-tint);
  -webkit-backdrop-filter: blur(3px) saturate(185%);
  backdrop-filter: blur(3px) saturate(185%);
  filter: var(--lgn-filter);
  isolation: isolate;
  transform: translateZ(0);
  will-change: filter;
}
.lgn-glass::after {
  z-index: 1;
  background:
    linear-gradient(-58deg, transparent 34%, var(--lgn-sheen) 47%, var(--lgn-sheen) 51%, transparent 62%),
    linear-gradient(180deg, var(--lgn-sheen-soft), transparent 48%, var(--lgn-shade));
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.2),
    inset 0 -1px 0 var(--lgn-shade);
  animation: lgn-fade 420ms ease-out both;
}
@keyframes lgn-enter {
  from { transform: translateY(-12px) scale(0.96); border-color: transparent; box-shadow: none; }
}
@keyframes lgn-enter-up {
  from { transform: translateY(14px) scale(0.96); border-color: transparent; box-shadow: none; }
}
@keyframes lgn-fade {
  from { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .lgn-glass,
  .lgn-glass > *,
  .lgn-glass::before,
  .lgn-glass::after {
    animation: none;
  }
}

/* Demo backdrop only: hard-edged painted photos so the refraction is visible. */
.lgn-demo-sky { background: linear-gradient(180deg, #bfdbfe 0%, #dbeafe 26%, #fef3c7 50%, #fdba74 72%, #f43f5e 100%); }
.lgn-demo-sky-dark { background: linear-gradient(180deg, #0b1026 0%, #1e1b4b 32%, #5b21b6 58%, #ea580c 82%, #fbbf24 100%); }
.lgn-demo-grid {
  background-image: linear-gradient(to right, var(--lgn-demo-line) 1px, transparent 1px), linear-gradient(to bottom, var(--lgn-demo-line) 1px, transparent 1px);
  background-size: 56px 56px;
  -webkit-mask-image: linear-gradient(#000 0 35%, transparent 75%);
  mask-image: linear-gradient(#000 0 35%, transparent 75%);
}
.lgn-demo-ocean { background: radial-gradient(circle at 72% 30%, #fde68a 0 10%, transparent 10.5%), linear-gradient(180deg, #7dd3fc 0%, #38bdf8 50%, #0369a1 50.5%, #0c4a6e 100%); }
.lgn-demo-forest { background: repeating-linear-gradient(90deg, rgb(5 46 22 / 0.35) 0 7px, transparent 7px 26px), linear-gradient(170deg, #bbf7d0 0%, #22c55e 45%, #14532d 100%); }
.lgn-demo-neon { background: radial-gradient(circle at 30% 68%, #f0abfc 0 13%, transparent 13.5%), linear-gradient(135deg, #4c1d95 0%, #db2777 55%, #f97316 100%); }
.lgn-demo-desert { background: radial-gradient(circle at 50% 36%, #fff7ed 0 11%, transparent 11.5%), linear-gradient(180deg, #fdba74 0 56%, #c2410c 56% 72%, #7c2d12 72%); }
.lgn-demo-glacier { background: linear-gradient(115deg, transparent 0 48%, rgb(255 255 255 / 0.55) 48% 52%, transparent 52%), linear-gradient(200deg, #e0f2fe 0%, #7dd3fc 45%, #1d4ed8 100%); }
.lgn-demo-citrus { background: radial-gradient(circle at 40% 42%, #fef08a 0 20%, #facc15 20.5% 28%, transparent 28.5%), linear-gradient(135deg, #65a30d 0%, #14b8a6 100%); }
`

const noopSubscribe = () => () => {}

/**
 * `filter: url()` on a backdrop-filtered layer only renders in Chromium. Safari
 * and Firefox get the frosted fallback. Server render and first paint use the
 * fallback too, then hydrate to refraction.
 */
function useSvgRefractionSupport() {
  return useSyncExternalStore(
    noopSubscribe,
    () => /Chrome\/\d/.test(navigator.userAgent),
    () => false,
  )
}

export type LiquidGlassAppearance = 'light' | 'dark'

export type LiquidGlassNavProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** Nav content: logo, links, call to action. */
  children?: ReactNode
  /** Glass tint, rim and shadow tuned for light or dark pages. */
  appearance?: LiquidGlassAppearance
  /** Direction of the enter animation: `top` drops in, `bottom` rises up. */
  placement?: 'top' | 'bottom'
  /**
   * `auto` uses SVG refraction where it renders (Chromium) and the frosted blur
   * elsewhere. `svg` forces refraction, `blur` forces the fallback.
   */
  refraction?: 'auto' | 'svg' | 'blur'
  /** Displacement strength in px at the rims. Redline uses 46. */
  displacement?: number
}

/**
 * Liquid glass surface: a self-contained SVG displacement filter (unique id per
 * instance) bends the backdrop behind the bar, with a sheen band and lit rim.
 */
export function LiquidGlassNav({
  children,
  appearance = 'dark',
  placement = 'top',
  refraction = 'auto',
  displacement = 46,
  className,
  style,
  ...props
}: LiquidGlassNavProps) {
  const filterId = `lgn-refraction-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const supportsSvg = useSvgRefractionSupport()
  const refractionOn = refraction === 'svg' || (refraction === 'auto' && supportsSvg)

  return (
    <>
      <style>{GLASS_CSS}</style>
      <svg
        aria-hidden="true"
        focusable="false"
        className="absolute size-0"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter
            id={filterId}
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            filterUnits="objectBoundingBox"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={REFRACTION_X_MAP}
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="rampX"
            />
            <feImage
              href={REFRACTION_Y_MAP}
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              result="rampY"
            />
            <feColorMatrix
              in="rampX"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1"
              result="mapX"
            />
            <feColorMatrix
              in="rampY"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 0 1"
              result="mapY"
            />
            <feComposite
              in="mapX"
              in2="mapY"
              operator="arithmetic"
              k1="0"
              k2="1"
              k3="1"
              k4="0"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={displacement}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>
      <div
        data-lgn-glass=""
        data-appearance={appearance}
        data-placement={placement}
        data-refraction={refractionOn ? 'on' : undefined}
        className={`lgn-glass ${className ?? ''}`}
        style={{ '--lgn-filter': `url(#${filterId})`, ...style } as CSSProperties}
        {...props}
      >
        {children}
      </div>
    </>
  )
}

export type LiquidGlassNavTab = {
  label: string
  href: string
  /** 20px outline icon; the label shows beside it only while the tab is active. */
  icon: ReactNode
}

const tabIcons = {
  home: (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.75"
      stroke="currentColor"
      className="size-5 shrink-0"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
      />
    </svg>
  ),
  search: (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.75"
      stroke="currentColor"
      className="size-5 shrink-0"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
      />
    </svg>
  ),
  album: (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.75"
      stroke="currentColor"
      className="size-5 shrink-0"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 15.75l5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
      />
    </svg>
  ),
  user: (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.75"
      stroke="currentColor"
      className="size-5 shrink-0"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
      />
    </svg>
  ),
}

const defaultTabs: LiquidGlassNavTab[] = [
  { label: 'Library', href: '#library', icon: tabIcons.home },
  { label: 'Search', href: '#search', icon: tabIcons.search },
  { label: 'Albums', href: '#albums', icon: tabIcons.album },
  { label: 'Profile', href: '#profile', icon: tabIcons.user },
]

function useActiveIndex(
  activeIndex: number | undefined,
  defaultActiveIndex: number,
  onActiveChange?: (index: number) => void,
) {
  const [ownIndex, setOwnIndex] = useState(defaultActiveIndex)
  const current = activeIndex ?? ownIndex
  const select = (event: MouseEvent<HTMLAnchorElement>, index: number, href: string) => {
    // Demo only: in-page placeholder links mark themselves active instead of jumping.
    if (href.startsWith('#')) {
      event.preventDefault()
    }
    setOwnIndex(index)
    onActiveChange?.(index)
  }
  return [current, select] as const
}

export type LiquidGlassNavVariant2DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** Replaces the component's default content while preserving its outer container. */
  children?: ReactNode
  /** Transforms the default content without copying the component's internal markup. */
  renderContent?: (defaultContent: ReactNode) => ReactNode
  /** Renders immediately before the main content. */
  before?: ReactNode
  /** Renders immediately after the main content. */
  after?: ReactNode
  /** Selects an application state. The default state preserves the original component UI. */
  state?: TesseraComponentState
  loadingContent?: ReactNode
  emptyContent?: ReactNode
  errorContent?: ReactNode
  /** Three to five icon tabs. */
  tabs?: LiquidGlassNavTab[]
  /** Controlled active tab index. */
  activeIndex?: number
  /** Initial active tab index when uncontrolled. */
  defaultActiveIndex?: number
  /** Called with the index of the tab the user picks. */
  onActiveChange?: (index: number) => void
  /** Accessible name of the round call-to-action button. */
  ctaLabel?: string
  /** Call-to-action destination. */
  ctaHref?: string
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 */
export function LiquidGlassNavVariant2Dark({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  tabs = defaultTabs,
  activeIndex,
  defaultActiveIndex = 0,
  onActiveChange,
  ctaLabel = 'New edit',
  ctaHref = '#',
  ...props
}: LiquidGlassNavVariant2DarkProps) {
  const [current, select] = useActiveIndex(activeIndex, defaultActiveIndex, onActiveChange)
  const defaultContent = (
    <>
      <div className="relative mx-auto h-dvh max-w-[390px] overflow-hidden bg-gray-950 sm:h-[calc(100dvh-3rem)] sm:rounded-[2.25rem] sm:border sm:border-gray-800 sm:shadow-xl">
        <div data-lgn-scroll className="h-full overflow-y-auto overscroll-contain text-gray-100">
          <header className="px-5 pt-8 pb-4">
            <p className="text-xs font-medium text-gray-400">Tuesday, 24 December</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">Library</h1>
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-gray-800 px-3 py-2.5 text-sm text-gray-400">
              <svg
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.75"
                stroke="currentColor"
                className="size-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                />
              </svg>
              <span>Search 4,812 photos</span>
            </div>
          </header>
          <section className="px-3 pb-4">
            <h2 className="px-2 pb-2 text-sm font-semibold text-white">Graded this week</h2>
            <div className="grid grid-cols-2 gap-2">
              <div className="grid content-start gap-2">
                <figure className="lgn-demo-neon relative aspect-[3/4] overflow-hidden rounded-2xl">
                  <figcaption className="absolute bottom-2 left-2 rounded-full bg-gray-950/70 px-2 py-0.5 text-[11px] font-medium text-gray-100">
                    Shibuya, 23:40
                  </figcaption>
                </figure>
                <figure className="lgn-demo-citrus relative aspect-square overflow-hidden rounded-2xl">
                  <figcaption className="absolute bottom-2 left-2 rounded-full bg-gray-950/70 px-2 py-0.5 text-[11px] font-medium text-gray-100">
                    Market day
                  </figcaption>
                </figure>
                <figure className="lgn-demo-desert relative aspect-[3/4] overflow-hidden rounded-2xl">
                  <figcaption className="absolute bottom-2 left-2 rounded-full bg-gray-950/70 px-2 py-0.5 text-[11px] font-medium text-gray-100">
                    Joshua Tree
                  </figcaption>
                </figure>
                <figure className="lgn-demo-ocean relative aspect-square overflow-hidden rounded-2xl">
                  <figcaption className="absolute bottom-2 left-2 rounded-full bg-gray-950/70 px-2 py-0.5 text-[11px] font-medium text-gray-100">
                    Ko Lipe
                  </figcaption>
                </figure>
              </div>
              <div className="grid content-start gap-2">
                <figure className="lgn-demo-ocean relative aspect-square overflow-hidden rounded-2xl">
                  <figcaption className="absolute bottom-2 left-2 rounded-full bg-gray-950/70 px-2 py-0.5 text-[11px] font-medium text-gray-100">
                    Big Sur
                  </figcaption>
                </figure>
                <figure className="lgn-demo-glacier relative aspect-[3/4] overflow-hidden rounded-2xl">
                  <figcaption className="absolute bottom-2 left-2 rounded-full bg-gray-950/70 px-2 py-0.5 text-[11px] font-medium text-gray-100">
                    Vatnajökull
                  </figcaption>
                </figure>
                <figure className="lgn-demo-forest relative aspect-square overflow-hidden rounded-2xl">
                  <figcaption className="absolute bottom-2 left-2 rounded-full bg-gray-950/70 px-2 py-0.5 text-[11px] font-medium text-gray-100">
                    Hoh rainforest
                  </figcaption>
                </figure>
                <figure className="lgn-demo-neon relative aspect-[3/4] overflow-hidden rounded-2xl">
                  <figcaption className="absolute bottom-2 left-2 rounded-full bg-gray-950/70 px-2 py-0.5 text-[11px] font-medium text-gray-100">
                    Seoul rooftops
                  </figcaption>
                </figure>
              </div>
            </div>
          </section>
          <nav
            aria-label="Primary"
            className="pointer-events-none sticky bottom-0 z-30 flex justify-center px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <LiquidGlassNav
              appearance="dark"
              placement="bottom"
              className="pointer-events-auto flex items-center gap-1 rounded-full border p-1.5"
            >
              {tabs.map((tab, index) => (
                <a
                  key={tab.href}
                  href={tab.href}
                  data-lgn-link=""
                  aria-current={index === current ? 'page' : undefined}
                  onClick={(event) => select(event, index, tab.href)}
                  className="group flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium text-gray-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 aria-[current=page]:bg-white/12 aria-[current=page]:text-white"
                >
                  {tab.icon}
                  <span className="sr-only group-aria-[current=page]:not-sr-only">{tab.label}</span>
                </a>
              ))}
              <span aria-hidden="true" className="mx-1 h-6 w-px bg-white/15"></span>
              <a
                href={ctaHref}
                aria-label={ctaLabel}
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              >
                <svg
                  aria-hidden="true"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.75"
                  stroke="currentColor"
                  className="size-5"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
              </a>
            </LiquidGlassNav>
          </nav>
        </div>
      </div>
    </>
  )
  const content =
    children ??
    (state === 'loading'
      ? (loadingContent ?? <span role="status">Loading…</span>)
      : state === 'empty'
        ? (emptyContent ?? <span>No content available.</span>)
        : state === 'error'
          ? (errorContent ?? <span role="alert">Something went wrong.</span>)
          : renderContent
            ? renderContent(defaultContent)
            : defaultContent)

  return (
    <div className={className} aria-busy={state === 'loading' || undefined} {...props}>
      {before}
      {content}
      {after}
    </div>
  )
}

export default LiquidGlassNavVariant2Dark
