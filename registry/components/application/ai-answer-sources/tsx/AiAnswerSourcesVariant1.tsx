import { Fragment, useState, type ReactNode } from 'react'

export type AnswerSource = {
  domain: string
  title: string
  readMinutes: number
  excerpt: string
  href?: string
}

export type AnswerSegment = string | { cite: number } | { code: string }

export type AiAnswerSourcesVariant1Props = {
  question?: string
  meta?: string
  /** Answer text split into plain strings, inline code and citation markers (1-based). */
  answer?: AnswerSegment[]
  sources?: AnswerSource[]
  initialVisible?: number
  onOpenSource?: (source: AnswerSource, index: number) => void
  className?: string
}

const defaultSources: AnswerSource[] = [
  { domain: 'react.dev', title: 'React 19 release notes', readMinutes: 6, excerpt: 'Actions let you pass a function to form action. React manages the pending state, errors and sequential requests for you, so the form resets automatically after a successful submission.' },
  { domain: 'react.dev', title: 'useFormStatus reference', readMinutes: 4, excerpt: 'useFormStatus returns the status of the last form submission. It only reads the parent form, so call it from a component rendered inside the form, not in the same component that renders it.' },
  { domain: 'vercel.com', title: 'Optimistic updates with useOptimistic', readMinutes: 5, excerpt: 'useOptimistic takes the current state and an update function. While the action is pending you render the optimistic value; when it settles, React switches back to the real state.' },
  { domain: 'nextjs.org', title: 'Forms and mutations', readMinutes: 7, excerpt: 'Server Actions can be passed straight to a form action. Progressive enhancement means the form still submits before JavaScript has loaded.' },
  { domain: 'github.com', title: 'facebook/react #28491', readMinutes: 3, excerpt: 'Discussion of resetting uncontrolled form fields after an action resolves, and the requestFormReset escape hatch.' },
  { domain: 'kentcdodds.com', title: 'Forms in React 19', readMinutes: 9, excerpt: 'A walk through replacing onSubmit plus useState pending flags with actions, including error boundaries for failed submissions.' },
  { domain: 'developer.mozilla.org', title: 'FormData', readMinutes: 2, excerpt: 'The FormData interface builds key/value pairs from form fields. It is what an action function receives as its first argument.' },
]

const defaultAnswer: AnswerSegment[] = [
  'A ', { code: '<form>' }, ' can now take a function as its ', { code: 'action' }, ', so submissions run without a hand-written submit handler', { cite: 1 },
  '. Pending state comes from the new ', { code: 'useFormStatus' }, ' hook, which reads the nearest parent form', { cite: 2 },
  '. For optimistic UI, ', { code: 'useOptimistic' }, ' shows the expected result right away and rolls back if the action throws', { cite: 3 }, '.',
]

/**
 * Copy-and-own Tailwind component. An AI answer with numbered citation markers and a row of
 * source cards. Hovering or focusing a marker highlights its card; clicking a card marks it
 * Open and shows a two-line excerpt; an expander reveals the remaining sources.
 */
export function AiAnswerSourcesVariant1({
  question = 'What changed with form actions in React 19?',
  meta = 'Searched 7 sources · 4.2s',
  answer = defaultAnswer,
  sources = defaultSources,
  initialVisible = 3,
  onOpenSource,
  className,
}: AiAnswerSourcesVariant1Props) {
  const [open, setOpen] = useState(-1)
  const [hovered, setHovered] = useState(-1)
  const [expanded, setExpanded] = useState(false)
  const hiddenCount = Math.max(sources.length - initialVisible, 0)
  const visible = expanded ? sources : sources.slice(0, initialVisible)

  const openSource = (index: number) => {
    const next = open === index ? -1 : index
    setOpen(next)
    if (next >= 0) onOpenSource?.(sources[next], next)
  }

  const renderSegment = (segment: AnswerSegment, key: number): ReactNode => {
    if (typeof segment === 'string') return <Fragment key={key}>{segment}</Fragment>
    if ('code' in segment) {
      return (
        <code key={key} className="rounded bg-gray-100 px-1 font-mono text-[13px]">
          {segment.code}
        </code>
      )
    }
    const index = segment.cite - 1
    return (
      <button
        key={key}
        type="button"
        aria-label={`Source ${segment.cite}: ${sources[index]?.domain ?? ''}`}
        aria-current={open === index}
        onMouseEnter={() => setHovered(index)}
        onMouseLeave={() => setHovered(-1)}
        onFocus={() => setHovered(index)}
        onBlur={() => setHovered(-1)}
        onClick={() => {
          if (index >= initialVisible) setExpanded(true)
          setOpen(index)
        }}
        className="ml-0.5 inline-flex h-4 min-w-4 -translate-y-px items-center justify-center rounded bg-gray-100 px-1 align-middle text-[11px] leading-none font-medium text-gray-600 tabular-nums transition-colors hover:bg-blue-600 hover:text-white focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none aria-[current=true]:bg-blue-600 aria-[current=true]:text-white"
      >
        {segment.cite}
      </button>
    )
  }

  return (
    <article className={`text-sm ${className ?? ''}`} aria-label={question}>
      <h2 className="font-medium text-gray-900">{question}</h2>
      <p className="mt-1 text-xs text-gray-500 tabular-nums">{meta}</p>
      <p className="mt-3 text-[15px] leading-7 text-gray-700">{answer.map(renderSegment)}</p>

      <div className="mt-4 flex items-center justify-between">
        <h3 className="text-xs font-medium text-gray-500">Sources</h3>
        {hiddenCount > 0 && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => {
              if (expanded && open >= initialVisible) setOpen(-1)
              setExpanded(!expanded)
            }}
            className="rounded-md px-1.5 py-0.5 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
          >
            {expanded ? 'Show fewer' : `Show ${hiddenCount} more sources`}
          </button>
        )}
      </div>

      <ul className="-mx-6 mt-2 flex snap-x gap-2 overflow-x-auto px-6 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {visible.map((source, index) => {
          const isOpen = open === index
          return (
            <li key={`${source.domain}-${source.title}`} className="w-44 shrink-0 snap-start scroll-ml-6 sm:w-[calc((100%-1rem)/3)]">
              <button
                type="button"
                aria-pressed={isOpen}
                onClick={() => openSource(index)}
                className={`flex h-full w-full flex-col rounded-lg border p-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none ${
                  isOpen ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white hover:bg-gray-50'
                } ${hovered === index && !isOpen ? 'ring-2 ring-blue-500 ring-inset' : ''}`}
              >
                <span className="flex items-center gap-1.5 text-xs text-gray-500">
                  <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-gray-200 text-[9px] font-medium text-gray-700 uppercase">
                    {source.domain[0]}
                  </span>
                  <span className="min-w-0 truncate">{source.domain}</span>
                  <span className={`ml-auto tabular-nums ${isOpen ? 'font-medium text-blue-700' : 'text-gray-400'}`}>{isOpen ? 'Open' : index + 1}</span>
                </span>
                <span className="mt-1.5 line-clamp-2 text-[13px] leading-5 font-medium text-gray-900">{source.title}</span>
                <span className="mt-auto pt-1.5 text-xs text-gray-500 tabular-nums">{source.readMinutes} min read</span>
              </button>
            </li>
          )
        })}
      </ul>

      <div aria-live="polite">
        {open >= 0 && (
          <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5">
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span className="font-medium text-gray-900 tabular-nums">{open + 1}</span>
              <span className="min-w-0 truncate">
                {sources[open].domain} · {sources[open].title}
              </span>
              <a href={sources[open].href ?? '#'} className="ml-auto font-medium text-blue-600 hover:underline">
                Visit
              </a>
            </div>
            <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-gray-700">{sources[open].excerpt}</p>
          </div>
        )}
      </div>
    </article>
  )
}
