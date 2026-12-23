'use client'

/*
 * Ported from Arc UI — https://github.com/kuratlielia/uiarc (MIT, Copyright (c) 2026 Elia Kuratli).
 * Rewritten for Tessera with Tailwind classes and plain React (no motion library).
 */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type BillingToggleOption = {
  value: string
  label: string
  /** Short savings note, for example "Save 20%". */
  badge?: string
  /** Badge text once this option is selected, for example "You save $60". Defaults to `badge`. */
  activeBadge?: string
}

export type BillingPlanPrice = {
  amount: number
  /** Previous price, shown struck through when it is higher than `amount`. */
  was?: number
  /** Period after the price, for example "per month". */
  period?: string
}

export type BillingToggleProps = {
  value: string
  onValueChange: (value: string) => void
  options?: BillingToggleOption[]
  /** Accessible name of the radio group. */
  label?: string
  className?: string
}

export type BillingPriceProps = BillingPlanPrice & {
  currency?: string
  className?: string
}

const DEFAULT_OPTIONS: BillingToggleOption[] = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly', badge: 'Save 20%', activeBadge: 'You save $60' },
]

const DEFAULT_PRICES: Record<string, BillingPlanPrice> = {
  monthly: { amount: 25, period: 'per month' },
  yearly: { amount: 20, was: 25, period: 'per month, billed yearly' },
}

type SwapItem = { text: string; state: 'hidden' | 'shown' | 'gone' }

/** Keeps the outgoing text around long enough to rise and blur away while the incoming text rises into place. */
function useSwapItems(text: string) {
  const [items, setItems] = useState<SwapItem[]>([{ text, state: 'shown' }])
  const first = useRef(true)

  useLayoutEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setItems((previous) => [
      ...previous.filter((item) => item.text !== text).map((item) => ({ ...item, state: 'gone' as const })),
      { text, state: 'hidden' },
    ])
    let show = 0
    const enter = requestAnimationFrame(() => {
      show = requestAnimationFrame(() =>
        setItems((previous) => previous.map((item) => (item.text === text ? { ...item, state: 'shown' } : item))),
      )
    })
    const cleanup = window.setTimeout(
      () => setItems((previous) => previous.filter((item) => item.state !== 'gone')),
      220,
    )
    return () => {
      cancelAnimationFrame(enter)
      cancelAnimationFrame(show)
      window.clearTimeout(cleanup)
    }
  }, [text])

  return items
}

const swapTextClass =
  'transition-[opacity,translate,filter] duration-200 ease-[cubic-bezier(.16,1,.3,1)] data-[state=gone]:-translate-y-[.45em] data-[state=gone]:opacity-0 data-[state=gone]:blur-[2px] data-[state=gone]:duration-150 data-[state=hidden]:translate-y-[.45em] data-[state=hidden]:opacity-0 data-[state=hidden]:blur-[2px] data-[state=hidden]:transition-none motion-reduce:translate-y-0 motion-reduce:blur-none motion-reduce:transition-opacity'

/** Text that swaps in place. Every candidate reserves the same grid cell, so nothing around it moves. */
function StableSwap({ text, candidates }: { text: string; candidates: string[] }) {
  const items = useSwapItems(text)
  return (
    <span className="relative inline-grid justify-items-center overflow-y-clip">
      {[...new Set(candidates)].map((candidate) => (
        <span key={`sizer-${candidate}`} aria-hidden="true" className="invisible col-start-1 row-start-1">
          {candidate}
        </span>
      ))}
      {items.map((item) => (
        <span
          key={item.text}
          data-state={item.state}
          aria-hidden={item.text !== text || undefined}
          className={`col-start-1 row-start-1 ${swapTextClass}`}
        >
          {item.text}
        </span>
      ))}
    </span>
  )
}

/**
 * A billing period switch. One thumb glides between the options, and the savings note on the cheaper
 * period tints and rewrites itself in place once it is chosen. Arrow keys, Home and End move the selection.
 */
export function BillingToggle({ value, onValueChange, options = DEFAULT_OPTIONS, label = 'Billing period', className }: BillingToggleProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const refs = useRef<Array<HTMLButtonElement | null>>([])
  const [thumb, setThumb] = useState<{ x: number; width: number } | null>(null)
  const [ready, setReady] = useState(false)
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )

  const measure = useCallback(() => {
    const node = refs.current[selectedIndex]
    if (!node) return
    // Physical left: offsetLeft is measured from the same padding edge in LTR and RTL.
    setThumb((current) =>
      current && current.x === node.offsetLeft && current.width === node.offsetWidth
        ? current
        : { x: node.offsetLeft, width: node.offsetWidth },
    )
  }, [selectedIndex])

  useLayoutEffect(() => {
    measure()
    const root = rootRef.current
    if (!root || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [measure])

  useEffect(() => {
    if (!thumb || ready) return
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [thumb, ready])

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const flip = rootRef.current && getComputedStyle(rootRef.current).direction === 'rtl' ? -1 : 1
    const steps: Record<string, number> = { ArrowRight: flip, ArrowLeft: -flip, ArrowDown: 1, ArrowUp: -1 }
    const step = steps[event.key] ?? 0
    const target =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? options.length - 1
          : step
            ? (index + step + options.length) % options.length
            : -1
    if (target < 0) return
    event.preventDefault()
    onValueChange(options[target]!.value)
    refs.current[target]?.focus()
  }

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-label={label}
      className={`relative isolate inline-flex max-w-full items-center rounded-full border border-gray-800 bg-gray-950 p-[3px] text-sm leading-none ${className ?? ''}`}
    >
      {thumb ? (
        <span
          aria-hidden="true"
          style={{ translate: `${thumb.x}px 0`, width: `${thumb.width}px` }}
          className={`pointer-events-none absolute top-[3px] bottom-[3px] left-0 -z-10 rounded-full bg-gray-800 shadow-sm ring-1 ring-white/10 ${ready ? 'transition-[translate,width] duration-[240ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none' : ''}`}
        />
      ) : null}
      {options.map((option, index) => {
        const selected = index === selectedIndex
        const badgeText = selected ? (option.activeBadge ?? option.badge) : option.badge
        const candidates = [option.badge, option.activeBadge].filter((text): text is string => Boolean(text))
        return (
          <button
            key={option.value}
            ref={(node) => {
              refs.current[index] = node
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onValueChange(option.value)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`group relative inline-flex h-[34px] cursor-pointer items-center rounded-full font-medium whitespace-nowrap text-gray-400 transition-colors duration-150 hover:text-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-white aria-checked:cursor-default aria-checked:text-white motion-reduce:transition-none ${badgeText ? 'ps-3.5 pe-[5px]' : 'px-3.5'}`}
          >
            {selected && !thumb ? (
              <span aria-hidden="true" className="absolute inset-0 -z-10 rounded-full bg-gray-800 shadow-sm ring-1 ring-white/10" />
            ) : null}
            <span className="inline-flex items-center gap-2 transition-transform duration-150 group-active:scale-[.97] group-aria-checked:group-active:scale-100">
              {option.label}
              {badgeText ? (
                <span className="inline-flex h-6 items-center rounded-full bg-white/10 px-2 text-xs font-medium text-gray-300 tabular-nums transition-colors duration-200 group-aria-checked:bg-emerald-400/15 group-aria-checked:text-emerald-300 motion-reduce:transition-none">
                  <StableSwap text={badgeText} candidates={candidates} />
                </span>
              ) : null}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Rolling digits: each place is a 0–9 column translated to its digit. */
function RollingNumber({ value }: { value: string }) {
  const chars = value.split('')
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex">
        {chars.map((char, index) =>
          /\d/.test(char) ? (
            <span key={chars.length - index} className="relative inline-block h-[1em] overflow-y-clip">
              <span
                style={{ translate: `0 -${Number(char)}em` }}
                className="flex flex-col transition-[translate] duration-[600ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
              >
                {'0123456789'.split('').map((digit) => (
                  <span key={digit} className="block h-[1em] leading-none">
                    {digit}
                  </span>
                ))}
              </span>
            </span>
          ) : (
            <span key={`${chars.length - index}-${char}`}>{char}</span>
          ),
        )}
      </span>
    </>
  )
}

/** A price that rolls to its new amount. The old price and the period ease their width, so nothing beside them jumps. */
export function BillingPrice({ amount, was, period, currency = '$', className }: BillingPriceProps) {
  const showWas = was !== undefined && was > amount
  const wasRef = useRef<HTMLModElement>(null)
  const sizerRef = useRef<HTMLSpanElement>(null)
  const [wasWidth, setWasWidth] = useState(0)
  const [periodWidth, setPeriodWidth] = useState<number | undefined>(undefined)
  const periodItems = useSwapItems(period ?? '')

  useLayoutEffect(() => {
    if (wasRef.current) setWasWidth(wasRef.current.offsetWidth)
  }, [was, currency])

  useLayoutEffect(() => {
    if (sizerRef.current) setPeriodWidth(sizerRef.current.offsetWidth)
  }, [period])

  return (
    <span className={`inline-flex min-w-0 flex-wrap items-end gap-x-2.5 gap-y-1 ${className ?? ''}`}>
      <span className="inline-flex items-start text-4xl leading-none font-semibold tracking-tight text-white tabular-nums">
        <span className="mt-[.12em] me-[.04em] text-[.55em] font-medium text-gray-400">{currency}</span>
        <RollingNumber value={String(amount)} />
      </span>
      <span className="inline-flex items-baseline pb-[.3em] text-sm whitespace-nowrap text-gray-400">
        <span
          aria-hidden={!showWas || undefined}
          style={{ width: showWas ? `${wasWidth}px` : '0px', opacity: showWas ? 1 : 0 }}
          className="inline-block overflow-x-clip transition-[width,opacity] duration-[240ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
        >
          <del ref={wasRef} className="inline-block pe-1.5 tabular-nums">
            {was !== undefined ? `${currency}${was}` : ''}
          </del>
        </span>
        {period ? (
          <span
            style={periodWidth === undefined ? undefined : { width: `${periodWidth}px` }}
            className="relative inline-block overflow-x-clip transition-[width] duration-[240ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
          >
            <span ref={sizerRef} aria-hidden="true" className="invisible inline-block">
              {period}
            </span>
            {periodItems.map((item) => (
              <span
                key={item.text}
                data-state={item.state}
                aria-hidden={item.text !== period || undefined}
                className={`absolute start-0 top-0 inline-block ${swapTextClass}`}
              >
                {item.text}
              </span>
            ))}
          </span>
        ) : null}
      </span>
    </span>
  )
}

export type BillingToggleVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue'> & {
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
  /** Plan name shown at the top of the card. */
  heading?: string
  /** Supporting copy under the plan name. */
  description?: ReactNode
  /** Selected billing period. Pass with `onValueChange` to control the toggle. */
  value?: string
  /** Initial billing period when uncontrolled. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  options?: BillingToggleOption[]
  /** Price for each option value. */
  prices?: Record<string, BillingPlanPrice>
  currency?: string
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 */
export function BillingToggleVariant1Dark({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  heading = 'Pro',
  description = 'Unlimited projects, priority support, and team roles.',
  value,
  defaultValue = 'monthly',
  onValueChange,
  options = DEFAULT_OPTIONS,
  prices = DEFAULT_PRICES,
  currency = '$',
  ...props
}: BillingToggleVariant1DarkProps) {
  const [ownValue, setOwnValue] = useState(defaultValue)
  const selected = value ?? ownValue
  const price = prices[selected] ?? { amount: 0 }
  const select = (next: string) => {
    setOwnValue(next)
    onValueChange?.(next)
  }

  const defaultContent = (
    <>
      <div className="w-full max-w-sm rounded-xl border border-gray-800 bg-gray-900 p-6 shadow-sm">
        <h2 className="text-base font-semibold text-white">{heading}</h2>
        <p className="mt-1 text-sm text-gray-400">{description}</p>
        <BillingToggle value={selected} onValueChange={select} options={options} className="mt-5" />
        <div className="mt-5 flex">
          <BillingPrice amount={price.amount} was={price.was} period={price.period} currency={currency} />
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

export default BillingToggleVariant1Dark
