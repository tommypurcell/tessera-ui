'use client'

/*
 * Ported from Arc UI — https://github.com/kuratlielia/uiarc (MIT, Copyright (c) 2026 Elia Kuratli).
 * Rewritten for Tessera with Tailwind classes and plain React (no motion library).
 */
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type ExpandingSearchItem = {
  id: string
  title: string
  /** One short line under the title, such as the type, owner, or last edit. */
  meta?: string
  /** Results gather under this heading, in the order groups first appear in `items`. */
  group?: string
  icon?: ReactNode
  /** Extra words that should also find this item. */
  keywords?: string[]
}

export type ExpandingSearchProps = {
  /** Names the button, the field, and the results, such as "Search projects and docs". */
  label: string
  items: ExpandingSearchItem[]
  /** Shown before anything is typed, such as recent searches. */
  suggestions?: ExpandingSearchItem[]
  suggestionsLabel?: string
  placeholder?: string
  /** Called after a result is chosen with a click or Enter. The field folds back into the icon first. */
  onSelect?: (item: ExpandingSearchItem) => void
  onExpandedChange?: (expanded: boolean) => void
  /** The widest the field grows, in px. It never grows past its container. */
  expandedWidth?: number
  maxResults?: number
  /** Where the button sits: on the start or end edge, growing away from it, or in the middle, growing evenly to both sides. */
  anchor?: 'start' | 'center' | 'end'
  /** A short tip under the empty state. */
  emptyHint?: string
  className?: string
}

type Group = { name: string; items: ExpandingSearchItem[] }
type Mode = 'suggestions' | 'results' | 'empty'

const CONTROL_SIZE = 40

/** Title starts beat word starts, which beat matches inside a word, which beat keyword and meta matches. Ties keep the original order. */
function rank(items: ExpandingSearchItem[], query: string, limit: number) {
  const q = query.toLocaleLowerCase()
  const scored: { item: ExpandingSearchItem; score: number; order: number }[] = []
  items.forEach((item, order) => {
    const title = item.title.toLocaleLowerCase()
    const at = title.indexOf(q)
    const extra = [item.meta ?? '', ...(item.keywords ?? [])].some((word) => word.toLocaleLowerCase().includes(q))
    const score = at === 0 ? 0 : at > 0 && /[\s\-/]/.test(title[at - 1]!) ? 1 : at > 0 ? 2 : extra ? 3 : -1
    if (score >= 0) scored.push({ item, score, order })
  })
  return scored
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .slice(0, limit)
    .map((entry) => entry.item)
}

function groupBy(list: ExpandingSearchItem[], source: ExpandingSearchItem[]): Group[] {
  const first = new Map<string, number>()
  source.forEach((item, index) => {
    const name = item.group ?? ''
    if (!first.has(name)) first.set(name, index)
  })
  const groups = new Map<string, ExpandingSearchItem[]>()
  list.forEach((item) => {
    const name = item.group ?? ''
    groups.set(name, [...(groups.get(name) ?? []), item])
  })
  return [...groups]
    .sort((a, b) => (first.get(a[0]) ?? 0) - (first.get(b[0]) ?? 0))
    .map(([name, items]) => ({ name, items }))
}

function Match({ text, query }: { text: string; query: string }) {
  const at = query ? text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase()) : -1
  if (at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-medium text-gray-100">{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  )
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(query.matches)
    const onChange = () => setReduced(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])
  return reduced
}

const anchorClasses = {
  start: 'start-0',
  end: 'end-0',
  center: 'inset-x-0 mx-auto',
} as const

/**
 * A search that waits as an icon button until it is needed. Use it in headers and toolbars where a full field would
 * crowd the layout. The button morphs into the field, results unfold beneath it, and Escape, choosing a result, or
 * leaving the field empty folds it back into the icon. Place it in the space the field may grow into: it fills that
 * space's width and keeps the button on the `anchor` edge, or centered in it.
 */
export function ExpandingSearch({
  label,
  items,
  suggestions = [],
  suggestionsLabel = 'Recent',
  placeholder,
  onSelect,
  onExpandedChange,
  expandedWidth = 360,
  maxResults = 6,
  anchor = 'end',
  emptyHint = 'Try a shorter word or check the spelling.',
  className,
}: ExpandingSearchProps) {
  const id = useId()
  const reduced = usePrefersReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const highlightRef = useRef<HTMLSpanElement>(null)
  const lastLayout = useRef('')
  /** True while the last highlight move came from the keyboard, so only keyboard moves scroll the list. */
  const keyboard = useRef(false)
  const [expanded, setExpanded] = useState(false)
  const [focused, setFocused] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1)
  const [laneWidth, setLaneWidth] = useState(0)

  // The field grows to its own limit or its container, whichever is smaller.
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const measure = () => setLaneWidth(root.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [])
  const fullWidth = Math.max(CONTROL_SIZE, Math.min(expandedWidth, laneWidth || expandedWidth))

  function expand() {
    if (expanded) return
    setExpanded(true)
    setFocused(true)
    onExpandedChange?.(true)
  }

  function collapse(returnFocus: boolean) {
    if (!expanded) return
    setExpanded(false)
    setFocused(false)
    setQuery('')
    setActive(-1)
    onExpandedChange?.(false)
    if (returnFocus) window.requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }))
  }

  // The field is inert while folded, so focus moves once it is focusable. Opening runs inside the click, so touch keyboards open.
  useLayoutEffect(() => {
    if (expanded) inputRef.current?.focus({ preventScroll: true })
  }, [expanded])

  const trimmed = query.trim()
  const results = useMemo(() => (trimmed ? rank(items, trimmed, maxResults) : []), [items, trimmed, maxResults])
  const mode: Mode | null = !trimmed ? (suggestions.length ? 'suggestions' : null) : results.length ? 'results' : 'empty'
  const groups = useMemo<Group[]>(
    () =>
      mode === 'suggestions'
        ? [{ name: suggestionsLabel, items: suggestions }]
        : mode === 'results'
          ? groupBy(results, items)
          : [],
    [mode, suggestions, suggestionsLabel, results, items],
  )
  const flat = groups.flatMap((group) => group.items)
  const activeIndex = Math.min(active, flat.length - 1)
  const activeItem = flat[activeIndex]
  const optionId = (item: ExpandingSearchItem) => `${id}-${mode}-${item.id}`
  const listboxId = `${id}-${mode}-listbox`
  const panelOpen = expanded && focused && mode !== null
  const announcement = !panelOpen
    ? ''
    : mode === 'empty'
      ? `No results for ${trimmed}`
      : mode === 'results'
        ? `${flat.length} ${flat.length === 1 ? 'result' : 'results'}`
        : `${flat.length} ${suggestionsLabel.toLocaleLowerCase()} ${flat.length === 1 ? 'item' : 'items'}`
  const layoutKey = flat.map((item) => item.id).join('|')

  // One highlight glides between rows. New results place it without travel; moving within the same list animates it.
  useLayoutEffect(() => {
    const highlight = highlightRef.current
    const row = activeItem ? document.getElementById(optionId(activeItem)) : null
    if (!highlight) return
    if (!row) {
      highlight.style.opacity = '0'
      lastLayout.current = ''
      return
    }
    const instant = reduced || lastLayout.current !== layoutKey
    if (instant) highlight.style.transition = 'none'
    highlight.style.translate = `0 ${row.offsetTop}px`
    highlight.style.height = `${row.offsetHeight}px`
    highlight.style.opacity = '1'
    if (instant) {
      highlight.getBoundingClientRect()
      highlight.style.transition = ''
    }
    lastLayout.current = layoutKey
    if (keyboard.current) row.scrollIntoView({ block: 'nearest' })
    // optionId is derived from id and mode, which layoutKey and activeItem already track.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeItem?.id, layoutKey, reduced, mode, panelOpen])

  const choose = useCallback(
    (item: ExpandingSearchItem) => {
      collapse(true)
      onSelect?.(item)
    },
    // collapse only reads state through its closure and is recreated each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onSelect, expanded],
  )

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      collapse(true)
      return
    }
    if (!panelOpen || !flat.length) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      keyboard.current = true
      setActive(activeIndex < 0 ? (step > 0 ? 0 : flat.length - 1) : (activeIndex + step + flat.length) % flat.length)
    } else if (event.key === 'Enter' && activeItem) {
      event.preventDefault()
      choose(activeItem)
    }
  }

  let position = 0
  return (
    <div
      ref={rootRef}
      data-anchor={anchor}
      className={`pointer-events-none relative h-10 w-full min-w-10 ${className ?? ''}`}
    >
      <div
        data-expanded={expanded || undefined}
        style={{ width: expanded ? fullWidth : CONTROL_SIZE }}
        className={`group pointer-events-auto absolute top-0 h-10 overflow-hidden rounded-[20px] border border-gray-800 bg-gray-900 text-gray-400 transition-[width,border-radius,background-color,border-color,color,box-shadow] duration-[240ms] ease-[cubic-bezier(.22,1,.36,1)] has-[:focus-visible]:border-indigo-400 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-400/25 data-[expanded]:rounded-xl data-[expanded]:border-gray-600 data-[expanded]:text-gray-100 motion-reduce:transition-none [&:not([data-expanded]):hover]:bg-gray-800 [&:not([data-expanded]):hover]:text-gray-100 ${anchorClasses[anchor]}`}
      >
        <button
          ref={triggerRef}
          type="button"
          aria-label={label}
          hidden={expanded}
          onClick={expand}
          className="absolute inset-0 cursor-pointer rounded-[inherit] focus:outline-none"
        />
        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.75" stroke="currentColor" className="pointer-events-none absolute start-[10px] top-[10px] size-[18px] transition-colors duration-150 group-data-[expanded]:text-indigo-400 motion-reduce:transition-none">
          <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          inert={!expanded}
          value={query}
          placeholder={placeholder ?? label}
          aria-label={label}
          aria-haspopup="listbox"
          aria-expanded={panelOpen}
          aria-controls={panelOpen && mode !== 'empty' ? listboxId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={panelOpen && activeItem ? optionId(activeItem) : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          onChange={(event) => {
            const next = event.target.value
            setQuery(next)
            setActive(next.trim() ? 0 : -1)
            keyboard.current = false
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            // Switching windows keeps the search as it was.
            if (!document.hasFocus()) return
            setFocused(false)
            if (expanded && !inputRef.current?.value.trim()) collapse(false)
          }}
          onKeyDown={handleKeyDown}
          className="absolute inset-0 size-full truncate bg-transparent pe-10 ps-[38px] text-base text-gray-100 opacity-0 transition-opacity duration-[80ms] ease-out placeholder:text-gray-400 focus:outline-none group-data-[expanded]:opacity-100 group-data-[expanded]:duration-200 motion-reduce:transition-none sm:text-sm"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Clear search"
          data-show={(expanded && query) || undefined}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setQuery('')
            setActive(-1)
            inputRef.current?.focus({ preventScroll: true })
          }}
          className="absolute end-1 top-1 hidden size-7 cursor-pointer place-items-center rounded-full text-gray-400 transition-colors duration-150 hover:bg-gray-800 hover:text-gray-100 data-[show]:grid motion-reduce:transition-none"
        >
          <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="size-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div
        data-open={panelOpen || undefined}
        style={{ width: fullWidth }}
        className={`pointer-events-auto invisible absolute top-[calc(100%+8px)] z-40 -translate-y-1 overflow-hidden rounded-xl border border-gray-800 bg-gray-900 opacity-0 shadow-lg shadow-black/40 transition-[opacity,translate,visibility] duration-150 ease-[cubic-bezier(.16,1,.3,1)] data-[open]:visible data-[open]:translate-y-0 data-[open]:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none ${anchorClasses[anchor]}`}
      >
        <div className="max-h-[min(22rem,60vh)] overflow-y-auto overflow-x-hidden overscroll-contain p-1.5">
          {mode === 'empty' ? (
            <div className="grid gap-0.5 px-3 pb-3.5 pt-3">
              <p className="break-words text-sm font-medium text-gray-100">No results for “{trimmed}”</p>
              <p className="text-xs text-gray-400">{emptyHint}</p>
            </div>
          ) : mode ? (
            <div
              id={listboxId}
              role="listbox"
              aria-label={mode === 'suggestions' ? suggestionsLabel : `Results for ${trimmed}`}
              className="relative isolate flex flex-col gap-1"
            >
              <span
                ref={highlightRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 rounded-lg bg-white/10 opacity-0 transition-[translate,height,opacity] duration-150 ease-out motion-reduce:transition-none"
              />
              {groups.map((group) => {
                const headingId = `${listboxId}-${group.name || 'results'}`.replace(/\s+/g, '-')
                return (
                  <div key={group.name} role="group" aria-labelledby={group.name ? headingId : undefined}>
                    {group.name ? (
                      <div id={headingId} role="presentation" className="px-3 pb-1 pt-2 text-xs font-medium text-gray-400">
                        {group.name}
                      </div>
                    ) : null}
                    {group.items.map((item) => {
                      const index = position++
                      const on = index === activeIndex
                      return (
                        <div
                          key={item.id}
                          id={optionId(item)}
                          role="option"
                          aria-selected={on}
                          onPointerMove={() => {
                            if (!on) {
                              keyboard.current = false
                              setActive(index)
                            }
                          }}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => choose(item)}
                          className="relative flex min-h-12 cursor-pointer items-center gap-3 rounded-lg px-3 py-1.5 select-none"
                        >
                          {item.icon ? (
                            <span
                              aria-hidden="true"
                              className={`grid w-[18px] flex-none place-items-center transition-colors duration-150 motion-reduce:transition-none ${on ? 'text-gray-100' : 'text-gray-400'}`}
                            >
                              {item.icon}
                            </span>
                          ) : null}
                          <span className="grid min-w-0">
                            <span className="truncate text-sm text-gray-100">
                              <Match text={item.title} query={mode === 'results' ? trimmed : ''} />
                            </span>
                            {item.meta ? <span className="truncate text-xs text-gray-400">{item.meta}</span> : null}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          ) : null}
        </div>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  )
}

const iconClass = 'size-[18px]'

const docIcon = (
  <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={iconClass}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
  </svg>
)
const folderIcon = (
  <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={iconClass}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
  </svg>
)
const personIcon = (
  <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={iconClass}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
  </svg>
)

const defaultItems: ExpandingSearchItem[] = [
  { id: 'roadmap', title: 'Q3 roadmap', meta: 'Doc · edited 2h ago', group: 'Documents', icon: docIcon, keywords: ['plan'] },
  { id: 'pricing', title: 'Pricing page copy', meta: 'Doc · edited yesterday', group: 'Documents', icon: docIcon },
  { id: 'onboarding', title: 'Onboarding checklist', meta: 'Doc · edited 3 days ago', group: 'Documents', icon: docIcon },
  { id: 'release', title: 'Release notes 2.4', meta: 'Doc · edited last week', group: 'Documents', icon: docIcon },
  { id: 'brand', title: 'Brand guidelines', meta: 'Doc · edited last month', group: 'Documents', icon: docIcon },
  { id: 'acme', title: 'Acme marketing site', meta: 'Project · 12 members', group: 'Projects', icon: folderIcon, keywords: ['website'] },
  { id: 'mobile', title: 'Mobile app redesign', meta: 'Project · 8 members', group: 'Projects', icon: folderIcon },
  { id: 'billing', title: 'Billing migration', meta: 'Project · 5 members', group: 'Projects', icon: folderIcon },
  { id: 'design', title: 'Design system', meta: 'Project · 14 members', group: 'Projects', icon: folderIcon, keywords: ['components'] },
  { id: 'maya', title: 'Maya Chen', meta: 'Design lead', group: 'People', icon: personIcon },
  { id: 'priya', title: 'Priya Raman', meta: 'Engineering', group: 'People', icon: personIcon },
  { id: 'marcus', title: 'Marcus Webb', meta: 'Customer success', group: 'People', icon: personIcon },
]
const defaultSuggestions: ExpandingSearchItem[] = ['roadmap', 'design', 'maya'].map((itemId) => ({
  ...defaultItems.find((item) => item.id === itemId)!,
  group: '',
}))

const defaultRows = [
  { name: 'Q3 roadmap', note: 'Edited 2h ago' },
  { name: 'Acme marketing site', note: '12 members' },
  { name: 'Design system', note: 'Edited yesterday' },
]

export type ExpandingSearchVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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
  /** Heading of the workspace card. */
  heading?: string
  /** Names the button, the field, and the results. */
  label?: string
  /** Everything the search can find. */
  items?: ExpandingSearchItem[]
  /** Shown before anything is typed. */
  suggestions?: ExpandingSearchItem[]
  suggestionsLabel?: string
  placeholder?: string
  /** Called after a result is chosen. */
  onSelect?: (item: ExpandingSearchItem) => void
  onExpandedChange?: (expanded: boolean) => void
  /** The widest the field grows, in px. */
  expandedWidth?: number
  maxResults?: number
  anchor?: 'start' | 'center' | 'end'
  emptyHint?: string
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 */
export function ExpandingSearchVariant1Dark({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  heading = 'Workspace',
  label = 'Search projects and docs',
  items = defaultItems,
  suggestions = defaultSuggestions,
  suggestionsLabel,
  placeholder,
  onSelect,
  onExpandedChange,
  expandedWidth,
  maxResults,
  anchor,
  emptyHint,
  ...props
}: ExpandingSearchVariant1DarkProps) {
  const [lastOpened, setLastOpened] = useState<string | null>(null)
  const defaultContent = (
    <>
      <div className="w-full max-w-xl rounded-lg border border-gray-800 bg-gray-900 shadow-sm">
        <div className="flex items-center gap-3 border-b border-gray-800 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-100">{heading}</h2>
          <div className="min-w-10 flex-1">
            <ExpandingSearch
              label={label}
              items={items}
              suggestions={suggestions}
              suggestionsLabel={suggestionsLabel}
              placeholder={placeholder}
              onSelect={(item) => {
                setLastOpened(item.title)
                onSelect?.(item)
              }}
              onExpandedChange={onExpandedChange}
              expandedWidth={expandedWidth}
              maxResults={maxResults}
              anchor={anchor}
              emptyHint={emptyHint}
            />
          </div>
        </div>
        <div className="divide-y divide-gray-800 px-4 text-sm">
          {defaultRows.map((row) => (
            <div key={row.name} className="flex items-center justify-between py-3">
              <span className="text-gray-100">{row.name}</span>
              <span className="text-xs text-gray-400">{row.note}</span>
            </div>
          ))}
        </div>
        <p className="border-t border-gray-800 px-4 py-3 text-xs text-gray-400">
          Last opened: <span className="font-medium text-gray-100">{lastOpened ?? 'nothing yet'}</span>
        </p>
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

export default ExpandingSearchVariant1Dark
