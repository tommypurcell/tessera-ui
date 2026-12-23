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

export type LiquidGlassNavLink = {
  label: string
  href: string
}

const defaultLinks: LiquidGlassNavLink[] = [
  {
    label: 'Product',
    href: '#product',
  },
  {
    label: 'Film looks',
    href: '#looks',
  },
  {
    label: 'Pricing',
    href: '#pricing',
  },
  {
    label: 'Changelog',
    href: '#changelog',
  },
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

export type LiquidGlassNavVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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
  /** Brand name next to the logo mark. */
  brand?: string
  /** Up to about five links; they hide below the md breakpoint (use the compact variant on phones). */
  links?: LiquidGlassNavLink[]
  /** Controlled active link index. */
  activeIndex?: number
  /** Initial active link index when uncontrolled. */
  defaultActiveIndex?: number
  /** Called with the index of the link the user picks. */
  onActiveChange?: (index: number) => void
  /** Call-to-action label. */
  ctaLabel?: string
  /** Call-to-action destination. */
  ctaHref?: string
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 */
export function LiquidGlassNavVariant1Dark({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  brand = 'Halcyon',
  links = defaultLinks,
  activeIndex,
  defaultActiveIndex = 0,
  onActiveChange,
  ctaLabel = 'Start free trial',
  ctaHref = '#',
  ...props
}: LiquidGlassNavVariant1DarkProps) {
  const [current, select] = useActiveIndex(activeIndex, defaultActiveIndex, onActiveChange)
  const defaultContent = (
    <>
      <div
        data-lgn-scroll
        className="h-dvh overflow-y-auto overscroll-contain bg-gray-950 text-gray-100"
      >
        <header className="pointer-events-none sticky top-0 z-30 -mb-[70px] flex justify-center px-3 pt-3">
          <LiquidGlassNav
            appearance="dark"
            placement="top"
            className="pointer-events-auto flex w-full max-w-4xl items-center gap-3 rounded-2xl border py-2.5 pr-2.5 pl-4 sm:gap-6 sm:pl-5"
          >
            <a
              href="#"
              aria-label={`${brand} home`}
              className="flex shrink-0 items-center gap-2 rounded-lg text-[15px] font-semibold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6">
                <circle cx="12" cy="12" r="11" className="fill-blue-500" />
                <path d="M1.5 13.5h21a10.5 10.5 0 0 1-21 0Z" className="fill-gray-950" />
                <path
                  d="M5 16.5h14M8 19.5h8"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  className="stroke-blue-500"
                />
              </svg>
              <span>{brand}</span>
            </a>
            <nav aria-label="Primary" className="ml-auto hidden items-center gap-1 text-sm md:flex">
              {links.map((link, index) => (
                <a
                  key={link.href}
                  href={link.href}
                  data-lgn-link=""
                  aria-current={index === current ? 'page' : undefined}
                  onClick={(event) => select(event, index, link.href)}
                  className="rounded-lg px-3 py-1.5 font-medium text-gray-200 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 aria-[current=page]:bg-white/10 aria-[current=page]:text-white"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <a
              href={ctaHref}
              className="ml-auto shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 md:ml-0"
            >
              {ctaLabel}
            </a>
          </LiquidGlassNav>
        </header>

        <main>
          <section className="px-3 pt-3">
            <div className="lgn-demo-sky-dark relative isolate overflow-hidden rounded-[28px]">
              <div
                aria-hidden="true"
                className="lgn-demo-grid absolute inset-0 [--lgn-demo-line:rgb(255_255_255/0.1)]"
              ></div>
              <div
                aria-hidden="true"
                className="absolute -top-10 right-[16%] size-32 rounded-full bg-gray-100 ring-[18px] ring-white/10"
              ></div>
              <svg
                aria-hidden="true"
                viewBox="0 0 1200 220"
                preserveAspectRatio="none"
                className="absolute inset-x-0 bottom-0 h-44 w-full sm:h-56"
              >
                <path
                  d="M0 220V120l140-70 120 60 160-96 180 110 130-64 170 92 150-82 150 70v80Z"
                  className="fill-violet-950"
                />
                <path
                  d="M0 220v-58l180-62 150 70 190-90 170 96 160-56 180 64 170-40v76Z"
                  className="fill-gray-950"
                />
                <path
                  d="M0 220v-24l260-46 220 40 240-36 260 42 220-26v50Z"
                  className="fill-black"
                />
              </svg>
              <div className="relative px-6 pt-36 pb-56 text-center sm:pt-44 sm:pb-72">
                <p className="mx-auto inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-gray-100 ring-1 ring-white/15">
                  Halcyon 4 is here · Film looks for every RAW
                </p>
                <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-balance text-white sm:text-6xl">
                  Colour grading that keeps up with your shoot.
                </h1>
                <p className="mx-auto mt-5 max-w-xl text-base text-pretty text-gray-200 sm:text-lg">
                  Match a look once and Halcyon carries it across every frame, every camera and
                  every lighting change in the set.
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <a
                    href="#"
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                  >
                    Start free trial
                  </a>
                  <a
                    href="#"
                    className="rounded-lg bg-white/10 px-5 py-2.5 text-sm font-semibold text-white ring-1 ring-white/20 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                  >
                    Watch the 2-minute tour
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section id="looks" className="mx-auto max-w-6xl px-6 pt-20">
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Graded in one pass
            </h2>
            <p className="mt-2 max-w-2xl text-gray-400">
              Four shoots, four cameras, one reference frame each. No masks, no per-image fixes.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <figure className="lgn-demo-ocean relative aspect-[4/5] overflow-hidden rounded-2xl">
                <figcaption className="absolute bottom-3 left-3 rounded-full bg-gray-950/70 px-2.5 py-1 text-xs font-medium text-gray-100">
                  Coastal Kodak 400
                </figcaption>
              </figure>
              <figure className="lgn-demo-forest relative aspect-[4/5] overflow-hidden rounded-2xl">
                <figcaption className="absolute bottom-3 left-3 rounded-full bg-gray-950/70 px-2.5 py-1 text-xs font-medium text-gray-100">
                  Evergreen matte
                </figcaption>
              </figure>
              <figure className="lgn-demo-neon relative aspect-[4/5] overflow-hidden rounded-2xl">
                <figcaption className="absolute bottom-3 left-3 rounded-full bg-gray-950/70 px-2.5 py-1 text-xs font-medium text-gray-100">
                  Tokyo night
                </figcaption>
              </figure>
              <figure className="lgn-demo-desert relative aspect-[4/5] overflow-hidden rounded-2xl">
                <figcaption className="absolute bottom-3 left-3 rounded-full bg-gray-950/70 px-2.5 py-1 text-xs font-medium text-gray-100">
                  Mojave warm
                </figcaption>
              </figure>
            </div>
          </section>

          <section id="product" className="mx-auto grid max-w-6xl gap-4 px-6 pt-20 md:grid-cols-3">
            <div className="rounded-2xl border border-gray-800 bg-gray-900 p-6">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                <svg
                  aria-hidden="true"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.75"
                  stroke="currentColor"
                  className="size-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456Z"
                  />
                </svg>
              </span>
              <h3 className="mt-4 font-semibold text-white">Auto-match a reference</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-400">
                Drop in any frame you love and Halcyon matches its curves, split tones and grain
                across the whole shoot.
              </p>
            </div>
            <div className="rounded-2xl border border-gray-800 bg-gray-900 p-6">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                <svg
                  aria-hidden="true"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.75"
                  stroke="currentColor"
                  className="size-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.098 19.902a3.75 3.75 0 0 0 5.304 0l6.401-6.402M6.75 21A3.75 3.75 0 0 1 3 17.25V4.125C3 3.504 3.504 3 4.125 3h5.25c.621 0 1.125.504 1.125 1.125v4.072M6.75 21a3.75 3.75 0 0 0 3.75-3.75V8.197M6.75 21h13.125c.621 0 1.125-.504 1.125-1.125v-5.25c0-.621-.504-1.125-1.125-1.125h-4.072M10.5 8.197l2.88-2.88c.438-.439 1.15-.439 1.59 0l3.712 3.713c.44.44.44 1.152 0 1.59l-2.879 2.88M6.75 17.25h.008v.008H6.75v-.008Z"
                  />
                </svg>
              </span>
              <h3 className="mt-4 font-semibold text-white">Film looks, tuned by hand</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-400">
                Forty looks built from scanned negatives, each with a strength dial that stays
                natural at 100%.
              </p>
            </div>
            <div className="rounded-2xl border border-gray-800 bg-gray-900 p-6">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
                <svg
                  aria-hidden="true"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.75"
                  stroke="currentColor"
                  className="size-5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z"
                  />
                </svg>
              </span>
              <h3 className="mt-4 font-semibold text-white">Batch 2,000 RAWs in minutes</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-400">
                Grades render on your GPU while you cull, so the set is ready before the client
                gallery is.
              </p>
            </div>
          </section>

          <section className="mx-auto max-w-3xl px-6 pt-24 text-center">
            <p className="text-2xl font-medium tracking-tight text-balance text-gray-100 sm:text-3xl">
              “We shot a wedding on three bodies and two phones. Halcyon made it look like one
              camera by midnight.”
            </p>
            <p className="mt-4 text-sm text-gray-400">Maya Okafor, Okafor &amp; Lin Studio</p>
          </section>

          <section id="pricing" className="px-3 pt-24">
            <div className="mx-auto max-w-6xl rounded-[28px] bg-white px-6 py-14 text-center text-gray-950">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Free for 14 days, then $12 a month.
              </h2>
              <p className="mx-auto mt-3 max-w-md text-gray-600">
                Every film look, unlimited batches and the Lightroom plugin. Cancel from the app.
              </p>
              <a
                href="#"
                className="mt-7 inline-flex rounded-lg bg-gray-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              >
                Start free trial
              </a>
            </div>
          </section>

          <footer
            id="changelog"
            className="mx-auto mt-20 flex max-w-6xl flex-wrap justify-between gap-4 border-t border-gray-800 px-6 py-8 text-sm text-gray-500"
          >
            <p>© 2026 Halcyon Labs</p>
            <p>Version 4.2 · Released 18 December</p>
          </footer>
        </main>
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

export default LiquidGlassNavVariant1Dark
