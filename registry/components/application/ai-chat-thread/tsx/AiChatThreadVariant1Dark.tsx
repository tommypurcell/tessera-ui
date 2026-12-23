import { useCallback, useEffect, useRef, useState } from 'react'

export type AiChatSearchResult = { title: string; path: string }
export type AiChatSource = { id: string; label: string; title: string }
type Vote = 'up' | 'down' | null

export type AiChatThreadVariant1DarkProps = {
  title?: string
  model?: string
  firstQuestion?: string
  followUp?: string
  searchResults?: AiChatSearchResult[]
  sources?: AiChatSource[]
  /** Text already visible in the streaming reply. */
  streamPrefix?: string
  /** Words appended one by one over ~2 s. */
  streamWords?: string[]
  streamDurationMs?: number
  onFeedback?: (message: 'answer' | 'stream', vote: Vote) => void
  className?: string
}

const DEFAULT_RESULTS: AiChatSearchResult[] = [
  { title: 'Rotating API keys', path: 'docs/security/api-keys' },
  { title: 'Key expiry and grace periods', path: 'docs/security/key-lifecycle' },
  { title: 'Zero-downtime deploys', path: 'docs/deploy/rolling' },
]

const DEFAULT_SOURCES: AiChatSource[] = [
  { id: '1', label: 'api-keys', title: 'Rotating API keys' },
  { id: '2', label: 'key-lifecycle', title: 'Key expiry and grace periods' },
]

const DEFAULT_WORDS = ' POST /v1/keys, writes it to your secret store, redeploys, then revokes the old key once the 24-hour grace period ends.'
  .split(/(?= )/)

const iconButton =
  'flex size-7 items-center justify-center rounded-md hover:bg-gray-800 hover:text-gray-300 aria-pressed:bg-blue-500/10 aria-pressed:text-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none'

function AssistantAvatar() {
  return (
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-gray-800 bg-gray-900 text-gray-300" aria-hidden="true">
      <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path strokeLinecap="round" d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" />
      </svg>
    </span>
  )
}

function MessageActions({
  text,
  vote,
  onVote,
  onRegenerate,
}: {
  text: string
  vote: Vote
  onVote: (vote: Vote) => void
  onRegenerate: () => void
}) {
  const [status, setStatus] = useState('')
  const flash = (message: string) => {
    setStatus(message)
    window.setTimeout(() => setStatus(''), 1500)
  }

  return (
    <div className="-ml-1.5 flex items-center gap-0.5 text-gray-500">
      <button
        type="button"
        className={iconButton}
        aria-label="Copy response"
        onClick={() => {
          void navigator.clipboard?.writeText(text).catch(() => undefined)
          flash('Copied')
        }}
      >
        <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="8" y="8" width="12" height="12" rx="2" />
          <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
        </svg>
      </button>
      <button type="button" className={iconButton} aria-pressed={vote === 'up'} aria-label="Good response" onClick={() => onVote(vote === 'up' ? null : 'up')}>
        <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path strokeLinejoin="round" d="M7 10v10H4V10h3Zm0 0 4-7a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.3 20H7" />
        </svg>
      </button>
      <button type="button" className={iconButton} aria-pressed={vote === 'down'} aria-label="Bad response" onClick={() => onVote(vote === 'down' ? null : 'down')}>
        <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path strokeLinejoin="round" d="M17 14V4h3v10h-3Zm0 0-4 7a2 2 0 0 1-2-2v-4H5.5a2 2 0 0 1-2-2.3l1.2-7A2 2 0 0 1 6.7 4H17" />
        </svg>
      </button>
      <button
        type="button"
        className={iconButton}
        aria-label="Regenerate response"
        onClick={() => {
          onVote(null)
          onRegenerate()
        }}
      >
        <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4.5h-4.5" />
        </svg>
      </button>
      <span className="ml-1.5 text-xs text-gray-400" aria-live="polite">
        {status}
      </span>
    </div>
  )
}

/**
 * Copy-and-own Tailwind component. Assistant thread with a collapsible tool call, numbered
 * citations linked to source chips, per-message feedback and a reply that streams in.
 */
export function AiChatThreadVariant1Dark({
  title = 'Rotating production API keys',
  model = 'Claude Opus 5.5',
  firstQuestion = 'How do I rotate our production API keys without dropping live traffic?',
  followUp = 'Can we automate that in CI?',
  searchResults = DEFAULT_RESULTS,
  sources = DEFAULT_SOURCES,
  streamPrefix = 'Yes. Add a scheduled workflow that creates the new key with',
  streamWords = DEFAULT_WORDS,
  streamDurationMs = 2000,
  onFeedback,
  className,
}: AiChatThreadVariant1DarkProps) {
  const [resultsOpen, setResultsOpen] = useState(false)
  const [activeSource, setActiveSource] = useState<string | null>(null)
  const [answerVote, setAnswerVote] = useState<Vote>(null)
  const [streamVote, setStreamVote] = useState<Vote>(null)
  const [streamed, setStreamed] = useState(0)
  const timer = useRef<number | undefined>(undefined)

  const play = useCallback(() => {
    window.clearInterval(timer.current)
    setStreamed(0)
    let count = 0
    timer.current = window.setInterval(() => {
      count += 1
      setStreamed(count)
      if (count >= streamWords.length) window.clearInterval(timer.current)
    }, streamDurationMs / streamWords.length)
  }, [streamWords, streamDurationMs])

  useEffect(() => {
    const start = window.setTimeout(play, 500)
    return () => {
      window.clearTimeout(start)
      window.clearInterval(timer.current)
    }
  }, [play])

  const streaming = streamed < streamWords.length
  const streamText = streamPrefix + streamWords.slice(0, streamed).join('')

  const cite = (id: string) => {
    const source = sources.find((s) => s.id === id)
    return (
      <button
        type="button"
        onClick={() => setActiveSource(activeSource === id ? null : id)}
        aria-pressed={activeSource === id}
        aria-label={`Citation ${id}: ${source?.title ?? ''}`}
        className="ml-0.5 inline-flex size-4 -translate-y-px items-center justify-center rounded bg-gray-800 align-middle text-[10px] font-medium text-gray-400 tabular-nums hover:bg-blue-500/10 hover:text-blue-300 aria-pressed:bg-blue-500 aria-pressed:text-white focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
      >
        {id}
      </button>
    )
  }

  return (
    <section className={`rounded-xl border border-gray-800 bg-gray-900 shadow-sm ${className ?? ''}`} aria-label="Conversation">
      <header className="flex items-center justify-between gap-3 border-b border-gray-800 px-4 py-3">
        <h2 className="truncate text-sm font-medium text-gray-100">{title}</h2>
        <span className="shrink-0 text-xs text-gray-400">{model}</span>
      </header>

      <div className="flex flex-col gap-6 px-4 py-5">
        <div className="flex justify-end">
          <p className="max-w-[85%] rounded-2xl rounded-br-md bg-gray-800 px-3.5 py-2 text-sm leading-6 text-gray-100">{firstQuestion}</p>
        </div>

        <article className="flex gap-3" aria-label="Assistant">
          <AssistantAvatar />
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div>
              <button
                type="button"
                onClick={() => setResultsOpen((open) => !open)}
                className="group -ml-1.5 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[13px] text-gray-400 hover:bg-gray-800/50 hover:text-gray-300 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none"
                aria-expanded={resultsOpen}
                aria-controls="ai-chat-thread-results"
              >
                <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="6.5" />
                  <path strokeLinecap="round" d="m20 20-4.2-4.2" />
                </svg>
                <span>
                  <span className="font-medium text-gray-300">Searched docs</span> · {searchResults.length} results
                </span>
                <svg className="size-3.5 transition-transform group-aria-expanded:rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m9 6 6 6-6 6" />
                </svg>
              </button>
              <ol id="ai-chat-thread-results" className="mt-1.5 divide-y divide-gray-800 rounded-lg border border-gray-800 text-[13px]" hidden={!resultsOpen}>
                {searchResults.map((result) => (
                  <li key={result.path} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="truncate text-gray-100">{result.title}</span>
                    <span className="hidden truncate font-mono text-xs text-gray-400 sm:block">{result.path}</span>
                  </li>
                ))}
              </ol>
            </div>

            <p className="text-sm leading-6 text-gray-100">
              Issue a second key first and deploy it next to the old one, so both are valid while traffic moves over {cite('1')}. Revoked keys keep
              working for a 24-hour grace period, so a slow deploy will not cause 401s {cite('2')}.
            </p>

            <div className="flex flex-wrap gap-1.5">
              {sources.map((source) => (
                <span
                  key={source.id}
                  data-active={activeSource === source.id}
                  className="inline-flex h-6 items-center gap-1.5 rounded-md border border-gray-800 px-2 text-xs text-gray-400 data-[active=true]:border-blue-500/40 data-[active=true]:bg-blue-500/10 data-[active=true]:text-blue-300"
                >
                  <span className="font-medium tabular-nums">{source.id}</span>
                  {source.label}
                </span>
              ))}
            </div>

            <MessageActions
              text="Issue a second key first and deploy it next to the old one."
              vote={answerVote}
              onVote={(vote) => {
                setAnswerVote(vote)
                onFeedback?.('answer', vote)
              }}
              onRegenerate={() => undefined}
            />
          </div>
        </article>

        <div className="flex justify-end">
          <p className="max-w-[85%] rounded-2xl rounded-br-md bg-gray-800 px-3.5 py-2 text-sm leading-6 text-gray-100">{followUp}</p>
        </div>

        <article className="flex gap-3" aria-label="Assistant" aria-busy={streaming}>
          <AssistantAvatar />
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <p className="text-sm leading-6 text-gray-100">
              <span>{streamText}</span>
              {streaming ? <span className="ml-0.5 inline-block h-4 w-0.5 translate-y-[3px] animate-pulse bg-gray-100" aria-hidden="true" /> : null}
            </p>
            {streaming ? null : (
              <MessageActions
                text={streamText}
                vote={streamVote}
                onVote={(vote) => {
                  setStreamVote(vote)
                  onFeedback?.('stream', vote)
                }}
                onRegenerate={play}
              />
            )}
          </div>
        </article>
      </div>
    </section>
  )
}
