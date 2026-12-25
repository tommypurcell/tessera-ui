import { useEffect, useRef, useState } from 'react'

export type KbSourceType = 'url' | 'pdf' | 'page'
export type KbSourceStatus = 'ok' | 'stale' | 'Parsing' | 'Chunking' | 'Embedding' | 'Indexing'
export type KbSource = {
  type: KbSourceType
  name: string
  /** Size line under the name, e.g. "38 pages". */
  size: string
  status: KbSourceStatus
  chunks: number
  updated: string
}
export type KbHit = {
  source: string
  location: string
  score: number
  /** Chunk text; wrap the matched sentence in <mark>. */
  html: string
}
type Draft = { value: string; size: string; chunks: number; hit: string }

export type KnowledgeBaseIngestVariant1DarkProps = {
  title?: string
  embeddingModel?: string
  sources?: KbSource[]
  drafts?: Record<KbSourceType, Draft>
  hits?: KbHit[]
  question?: string
  onIngested?: (source: KbSource) => void
  onRetrieve?: (question: string, hits: KbHit[]) => void
  className?: string
}

const DEFAULT_DRAFTS: Record<KbSourceType, Draft> = {
  url: { value: 'https://docs.lumen.app/billing/annual-plans', size: '9 pages', chunks: 86, hit: 'Annual plans can be cancelled at any time. <mark>If you cancel within the first 6 months, we refund the unused months minus a 15% early-cancellation fee.</mark> Refunds go back to the original payment method.' },
  pdf: { value: 'Enterprise-SLA-v3.pdf', size: '22 pages', chunks: 140, hit: 'Section 4.2, Refunds. <mark>Annual contracts are refundable pro rata for unused full months during the first 6 months of the term.</mark> Credits apply after that.' },
  page: { value: 'Workspace / Refund playbook', size: '31 blocks', chunks: 24, hit: 'Annual refunds. <mark>Offer a prorated refund for unused months when the customer is within 6 months of purchase.</mark> Log the reason in the ticket.' },
}
const DEFAULT_SOURCES: KbSource[] = [
  { type: 'url', name: 'docs.lumen.app/billing', size: '38 pages', status: 'ok', chunks: 412, updated: 'Dec 24' },
  { type: 'pdf', name: 'Refund-policy-2026.pdf', size: '14 pages', status: 'ok', chunks: 96, updated: 'Dec 22' },
  { type: 'page', name: 'Workspace / Support macros', size: '52 blocks', status: 'ok', chunks: 188, updated: 'Dec 20' },
  { type: 'url', name: 'status.lumen.app/history', size: '120 pages', status: 'stale', chunks: 588, updated: 'Nov 30' },
]
const DEFAULT_HITS: KbHit[] = [
  { source: 'Refund-policy-2026.pdf', location: 'p. 3 · chunk 41', score: 0.84, html: 'Monthly plans are not refundable once a billing period starts. <mark>Annual plans are refunded pro rata, counted in unused full months.</mark>' },
  { source: 'Workspace / Support macros', location: 'chunk 117', score: 0.78, html: 'Macro: annual refund request. <mark>Confirm the purchase date, then quote the prorated amount from the billing tool.</mark> Never promise more than 5 days.' },
  { source: 'docs.lumen.app/billing', location: 'chunk 233', score: 0.71, html: '<mark>Switching from annual to monthly takes effect at your next renewal.</mark> You keep annual pricing until then.' },
]
const TYPE_LABEL: Record<KbSourceType, string> = { url: 'URL', pdf: 'PDF', page: 'Page' }
const STAGES = ['Parse', 'Chunk', 'Embed', 'Index'] as const
const STAGE_STATUS: KbSourceStatus[] = ['Parsing', 'Chunking', 'Embedding', 'Indexing']
const ROW = 'grid grid-cols-[minmax(0,1fr)_3.5rem] items-center gap-x-4 sm:grid-cols-[minmax(0,1fr)_6.5rem_4rem_4.5rem]'
const RADIO = 'flex-1 rounded-md px-2.5 py-1.5 text-gray-400 hover:text-gray-100 aria-checked:bg-gray-700 aria-checked:text-gray-100 aria-checked:shadow-sm focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none'
const INPUT = 'h-8 min-w-0 flex-1 rounded-lg border border-gray-800 bg-gray-900 px-3 text-[13px] text-gray-100 placeholder:text-gray-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 focus:outline-none'

function StatusPill({ status }: { status: KbSourceStatus }) {
  if (status === 'ok')
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-green-500/10 px-1.5 py-0.5 text-xs font-medium text-green-400">
        <span className="size-1.5 rounded-full bg-green-500" />
        Indexed
      </span>
    )
  if (status === 'stale')
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-xs font-medium text-amber-400">
        <span className="size-1.5 rounded-full bg-amber-400" />
        Stale
      </span>
    )
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-violet-400/10 px-1.5 py-0.5 text-xs font-medium text-violet-300">
      <span className="size-1.5 animate-pulse rounded-full bg-violet-500" />
      {status}
    </span>
  )
}

export function KnowledgeBaseIngestVariant1Dark({
  title = 'Help center knowledge base',
  embeddingModel = 'voyage-3-large',
  sources: initialSources = DEFAULT_SOURCES,
  drafts = DEFAULT_DRAFTS,
  hits = DEFAULT_HITS,
  question: initialQuestion = 'Can I get a refund on an annual plan after 3 months?',
  onIngested,
  onRetrieve,
  className = '',
}: KnowledgeBaseIngestVariant1DarkProps) {
  const [type, setType] = useState<KbSourceType>('url')
  const [value, setValue] = useState(drafts.url.value)
  const [sources, setSources] = useState<KbSource[]>(initialSources)
  const [ingest, setIngest] = useState<{ source: KbSource; type: KbSourceType; label: string } | null>(null)
  const [stage, setStage] = useState(-1)
  const [embedded, setEmbedded] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [question, setQuestion] = useState(initialQuestion)
  const [results, setResults] = useState<KbHit[] | 'loading' | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const startedAt = useRef(0)

  const busy = stage >= 0 && stage < 4
  const total = sources.reduce((s, x) => s + (x.status === 'ok' || x.status === 'stale' ? x.chunks : 0), 0)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    if (!busy) return
    const id = setInterval(() => setElapsed((Date.now() - startedAt.current) / 1000), 100)
    return () => clearInterval(id)
  }, [busy])

  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms))

  function pickType(t: KbSourceType) {
    if (busy) return
    setType(t)
    setValue(drafts[t].value)
  }

  function startIngest() {
    if (busy) return
    const d = drafts[type]
    const label = value.trim() || d.value
    const source: KbSource = { type, name: label.replace(/^https?:\/\//, ''), size: d.size, status: 'Parsing', chunks: d.chunks, updated: 'Just now' }
    // The source being ingested is always first in the list until it finishes.
    const setStatus = (status: KbSourceStatus) => setSources((list) => list.map((s, i) => (i === 0 ? { ...s, status } : s)))
    timers.current.forEach(clearTimeout)
    timers.current = []
    startedAt.current = Date.now()
    setElapsed(0)
    setEmbedded(0)
    setIngest({ source, type, label })
    setSources((list) => [source, ...list])
    setStage(0)
    later(() => { setStage(1); setStatus('Chunking') }, 1200)
    later(() => {
      setStage(2)
      setStatus('Embedding')
      const step = Math.ceil(d.chunks / 18)
      for (let k = 1; k <= 18; k++) later(() => setEmbedded((e) => Math.min(d.chunks, e + step)), k * 120)
    }, 2200)
    later(() => { setEmbedded(d.chunks); setStage(3); setStatus('Indexing') }, 4600)
    later(() => {
      setStage(4)
      setStatus('ok')
      setElapsed((Date.now() - startedAt.current) / 1000)
      onIngested?.({ ...source, status: 'ok' })
    }, 5400)
  }

  function retrieve() {
    setResults('loading')
    const fresh = ingest && stage > 3 ? [{ source: ingest.source.name, location: 'chunk 12', score: 0.91, html: drafts[ingest.type].hit }, ...hits.slice(0, 2)] : hits
    later(() => {
      setResults(fresh)
      onRetrieve?.(question, fresh)
    }, 700)
  }

  const d = ingest ? drafts[ingest.type] : drafts[type]
  const stageCounts = [d.size, `${d.chunks} chunks`, `${embedded} / ${d.chunks} vectors`, stage > 3 ? 'HNSW · ready' : 'HNSW']

  const content = (
    <section className={`rounded-xl border border-gray-800 bg-gray-900 shadow-sm ${className}`} aria-label="Knowledge base">
      <header className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 pb-3">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-gray-100">{title}</h2>
          <p className="mt-0.5 text-xs text-gray-400 tabular-nums">
            {sources.length} sources · {total.toLocaleString()} chunks · <span className="font-mono">{embeddingModel}</span> · 1024 dims
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-xs font-medium ${busy ? 'bg-violet-400/10 text-violet-300' : 'bg-green-500/10 text-green-400'}`} aria-live="polite">
          <span className={`size-1.5 rounded-full ${busy ? 'animate-pulse bg-violet-500' : 'bg-green-500'}`} />
          {busy ? 'Ingesting' : 'Ready'}
        </span>
      </header>

      <form
        className="flex flex-col gap-2 px-4 pb-4 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault()
          startIngest()
        }}
      >
        <div className="inline-flex shrink-0 rounded-lg bg-gray-800 p-0.5 text-xs font-medium" role="radiogroup" aria-label="Source type">
          {(['url', 'pdf', 'page'] as const).map((t) => (
            <button key={t} type="button" role="radio" aria-checked={type === t} onClick={() => pickType(t)} className={RADIO}>
              {TYPE_LABEL[t]}
            </button>
          ))}
        </div>
        <label className="sr-only" htmlFor="kb-source">
          Source
        </label>
        <input id="kb-source" className={`${INPUT} font-mono`} value={value} onChange={(e) => setValue(e.target.value)} />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-violet-500 px-3 text-[13px] font-medium text-white hover:bg-violet-400 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none disabled:cursor-default disabled:bg-gray-800 disabled:text-gray-400"
        >
          <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path strokeLinecap="round" d="M12 5v14M5 12h14" />
          </svg>
          Add source
        </button>
      </form>

      {ingest && (
        <div className="mx-4 mb-4 rounded-lg border border-gray-800 p-3" aria-live="polite">
          <div className="flex items-center justify-between gap-3">
            <p className="flex min-w-0 items-center gap-2 text-[13px] text-gray-100">
              <span className="shrink-0 rounded bg-gray-800 px-1 font-mono text-[11px] text-gray-400">{TYPE_LABEL[ingest.type]}</span>
              <span className="truncate font-mono">{ingest.label}</span>
            </p>
            <span className="shrink-0 text-xs text-gray-400 tabular-nums">{elapsed.toFixed(1)} s</span>
          </div>
          <ol className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            {STAGES.map((name, i) => {
              const st = i < stage ? 'done' : i === stage ? 'active' : 'wait'
              const width = st === 'done' ? 100 : st === 'active' ? (i === 2 ? (embedded / d.chunks) * 100 : 55) : 0
              return (
                <li key={name}>
                  <p className={`flex items-center gap-1.5 text-xs font-medium ${st === 'wait' ? 'text-gray-500' : 'text-gray-100'}`}>
                    {st === 'done' ? (
                      <span className="flex size-3.5 items-center justify-center rounded-full bg-green-500 text-white">
                        <svg className="size-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 5 5 9-10" />
                        </svg>
                      </span>
                    ) : st === 'active' ? (
                      <span className="size-3.5 animate-spin rounded-full border-2 border-gray-800 border-t-violet-400" />
                    ) : (
                      <span className="size-3.5 rounded-full border-2 border-gray-800" />
                    )}
                    {name}
                    <span className="sr-only">, {st}</span>
                  </p>
                  <p className="mt-1 text-xs text-gray-400 tabular-nums">{st === 'wait' ? 'Waiting' : stageCounts[i]}</p>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-gray-800">
                    <div className={`h-full rounded-full ${st === 'done' ? 'bg-green-500' : 'bg-violet-500'} transition-[width] duration-300`} style={{ width: `${width}%` }} />
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      )}

      <div className="border-t border-gray-800">
        <div className={`${ROW} bg-gray-800/60 px-4 py-2 text-xs font-medium text-gray-400`}>
          <span>Source</span>
          <span className="hidden sm:block">Status</span>
          <span className="text-right">Chunks</span>
          <span className="hidden text-right sm:block">Updated</span>
        </div>
        <ul className="divide-y divide-gray-800 border-t border-gray-800">
          {sources.map((s, i) => {
            const ready = s.status === 'ok' || s.status === 'stale'
            return (
              <li key={`${s.name}-${sources.length - i}`} className={`${ROW} px-4 py-2.5 text-[13px]`}>
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="w-9 shrink-0 rounded bg-gray-800 py-0.5 text-center font-mono text-[11px] text-gray-400">{TYPE_LABEL[s.type]}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-gray-100">{s.name}</span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-400">
                      <span className="sm:hidden">
                        <StatusPill status={s.status} />
                      </span>
                      {s.size}
                    </span>
                  </span>
                </span>
                <span className="hidden sm:block">
                  <StatusPill status={s.status} />
                </span>
                <span className="text-right text-gray-100 tabular-nums">
                  {ready ? s.chunks.toLocaleString() : <span className="text-gray-500">{stage >= 2 ? embedded : '—'}</span>}
                </span>
                <span className="hidden text-right text-xs text-gray-400 sm:block">{s.updated}</span>
              </li>
            )
          })}
        </ul>
      </div>

      <form
        className="border-t border-gray-800 px-4 py-4"
        onSubmit={(e) => {
          e.preventDefault()
          retrieve()
        }}
      >
        <label htmlFor="kb-question" className="text-xs font-medium text-gray-400">
          Test a question
        </label>
        <div className="mt-1.5 flex gap-2">
          <input id="kb-question" className={INPUT} value={question} onChange={(e) => setQuestion(e.target.value)} />
          <button type="submit" className="inline-flex h-8 shrink-0 items-center rounded-lg border border-gray-800 px-3 text-[13px] font-medium text-gray-300 hover:bg-gray-800/60 focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:outline-none">
            Retrieve
          </button>
        </div>
        {results && (
          <p className="mt-3 text-xs text-gray-400 tabular-nums" aria-live="polite">
            {results === 'loading' ? `Searching ${total.toLocaleString()} chunks…` : `Top ${results.length} of ${total.toLocaleString()} chunks · cosine similarity · 38 ms`}
          </p>
        )}
        <ol className="mt-2 space-y-2">
          {results === 'loading'
            ? [0, 1, 2].map((n) => <li key={n} className="h-16 animate-pulse rounded-lg bg-gray-800/60" />)
            : results?.map((h) => (
                <li key={h.source + h.location} className="rounded-lg border border-gray-800 p-3">
                  <div className="flex items-center justify-between gap-3 text-xs text-gray-400">
                    <span className="min-w-0 truncate">
                      <span className="text-gray-100">{h.source}</span> · <span className="font-mono">{h.location}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2 tabular-nums">
                      <span className="h-1 w-12 overflow-hidden rounded-full bg-gray-800">
                        <span className="block h-full rounded-full bg-violet-500" style={{ width: `${h.score * 100}%` }} />
                      </span>
                      <span className="text-gray-100">{h.score.toFixed(2)}</span>
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] text-gray-400 [&_mark]:rounded-sm [&_mark]:bg-violet-400/20 [&_mark]:px-0.5 [&_mark]:text-gray-100" dangerouslySetInnerHTML={{ __html: h.html }} />
                </li>
              ))}
        </ol>
      </form>
    </section>
  )

  return content
}
