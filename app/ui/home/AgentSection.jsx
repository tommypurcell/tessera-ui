'use client'

import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import '../library-card.css'

// Homepage "Built for your coding agent": four cards with live mocks of the
// agent surface (the npm CLI, SKILL.md and llms.txt). There is no MCP server.
// Every line of terminal output below is copied from a real run of
// bin/tessera-ui.js (search, add, theme scan/apply) in a scratch project;
// keep it in sync if the CLI output changes. The SKILL.md and llms.txt lines
// are read from the files at build time (app/page.jsx).

const SEARCH_COMMAND = 'npx tessera-ui search "agent progress"'
// `tessera-ui search "agent progress" --json`: title, id, category. 8 results.
const SEARCH_RESULTS = [
  ['Agent Plan Editor', 'application-agent-plan-editor', 'developer-tools'],
  ['Agent Run', 'application-agent-run', 'multi-step-progress'],
  ['Agent Swarm', 'application-agent-swarm', 'data-display'],
  ['Agent Approval Card', 'application-agent-approval-card', 'developer-tools'],
  ['Agent Tasks Board', 'application-agent-tasks-board', 'developer-tools'],
  ['Agent Timeline', 'application-agent-timeline', 'charts'],
]
const SEARCH_TOTAL = 8

const ADD_COMMAND = 'npx tessera-ui add application-agent-timeline --variant agent-timeline-1 --yes'
// `tessera-ui add ... --yes`: the install plan, then the one file it copies
// (the absolute destination path is shortened to the project-relative one).
const ADD_LINES = [
  { text: 'Install plan for application-agent-timeline/agent-timeline-1', tone: 'dim' },
  { text: 'Copy: agent-timeline-1.tsx → components/ui/agent-timeline-1.tsx' },
  { text: 'Dependencies: none', tone: 'dim' },
  { text: 'Installed components/ui/agent-timeline-1.tsx', tone: 'ok' },
  { text: 'Done. The component source is yours to edit.', tone: 'dim' },
]

const TYPE_MS = 28
const LINE_MS = 260

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Plays once when the card first scrolls into view; reduced motion jumps
// straight to the final frame. Returns a clock in ms since the start.
function usePlayOnce(ref, duration) {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const node = ref.current
    if (!node) {
      return undefined
    }
    if (prefersReducedMotion()) {
      setElapsed(duration)
      return undefined
    }
    let frame = 0
    let start = 0
    const tick = (now) => {
      start ||= now
      const next = Math.min(now - start, duration)
      setElapsed(next)
      if (next < duration) {
        frame = requestAnimationFrame(tick)
      }
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect()
          frame = requestAnimationFrame(tick)
        }
      },
      { threshold: 0.35 },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [ref, duration])
  return elapsed
}

function Prompt({ command, typed }) {
  const shown = command.slice(0, typed)
  const typing = typed < command.length
  return (
    <div className="agent-term-line">
      <span className="agent-term-prompt" aria-hidden="true">
        $
      </span>
      <span>
        {shown}
        {typing && <span className="agent-term-caret" aria-hidden="true" />}
      </span>
    </div>
  )
}

function Window({ title, children, className = '' }) {
  return (
    <div className={`agent-window ${className}`}>
      <div className="agent-window-bar" aria-hidden="true">
        <span className="agent-window-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="agent-window-title">{title}</span>
      </div>
      {children}
    </div>
  )
}

function SearchMock() {
  const ref = useRef(null)
  const typeEnd = SEARCH_COMMAND.length * TYPE_MS
  const elapsed = usePlayOnce(ref, typeEnd + 300 + SEARCH_RESULTS.length * 140 + 200)
  const typed = Math.floor(elapsed / TYPE_MS)
  const rows = Math.max(0, Math.floor((elapsed - typeEnd - 300) / 140) + 1)
  return (
    <div ref={ref} className="agent-mock">
      <Window title="~/my-app">
        <div className="agent-term" aria-label={`${SEARCH_COMMAND}, ${SEARCH_TOTAL} results`}>
          <Prompt command={SEARCH_COMMAND} typed={typed} />
          <div className="agent-results">
            {SEARCH_RESULTS.map(([title, id, kind], index) => (
              <div key={id} className="agent-result" data-shown={index < rows || undefined}>
                <span className="agent-result-title">{title}</span>
                <span className="agent-result-id">{id}</span>
                <span className="agent-result-kind">{kind}</span>
              </div>
            ))}
            <div className="agent-term-dim agent-result-more" data-shown={rows > SEARCH_RESULTS.length || undefined}>
              + {SEARCH_TOTAL - SEARCH_RESULTS.length} more · {SEARCH_TOTAL} results
            </div>
          </div>
        </div>
      </Window>
    </div>
  )
}

function AddMock() {
  const ref = useRef(null)
  const typeEnd = ADD_COMMAND.length * 18
  const elapsed = usePlayOnce(ref, typeEnd + 300 + ADD_LINES.length * LINE_MS)
  const typed = Math.floor(elapsed / 18)
  const lines = Math.max(0, Math.floor((elapsed - typeEnd - 300) / LINE_MS) + 1)
  return (
    <div ref={ref} className="agent-mock">
      <Window title="~/my-app">
        <div className="agent-term">
          <Prompt command={ADD_COMMAND} typed={typed} />
          <div className="agent-add-lines">
            {ADD_LINES.map(({ text, tone }, index) => (
              <div
                key={text}
                className={`agent-term-out ${tone ? `agent-term-${tone}` : ''}`}
                data-shown={index < lines || undefined}
              >
                {text}
              </div>
            ))}
          </div>
        </div>
      </Window>
    </div>
  )
}

function FilesMock({ files }) {
  const [active, setActive] = useState(0)
  const file = files[active]
  if (!file) {
    return null
  }
  return (
    <div className="agent-mock">
      <div className="agent-window">
        <div className="agent-tabs" role="tablist" aria-label="Agent docs">
          {files.map(({ name }, index) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={index === active}
              className="agent-tab"
              onClick={() => setActive(index)}
            >
              {name}
            </button>
          ))}
          <span className="agent-tab-path" aria-hidden="true">
            {file.path}
          </span>
        </div>
        <pre className="agent-file" role="tabpanel" aria-label={file.name}>
          {file.lines.map((line, index) => (
            <span key={index} className="agent-file-line">
              <span className="agent-file-num" aria-hidden="true">
                {index + 1}
              </span>
              <span className="agent-file-text">{line || ' '}</span>
            </span>
          ))}
        </pre>
      </div>
    </div>
  )
}

function Caret() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
    </svg>
  )
}

// `theme scan` read --color-brand from app/globals.css, `theme apply --colors
// indigo` rewrote the split button's indigo classes to the brand variable
// (with the old hex as fallback). The registry ships indigo-600, so "before"
// is indigo, not the site violet.
function ThemeMock() {
  const ref = useRef(null)
  const elapsed = usePlayOnce(ref, 1800)
  const applied = elapsed >= 1400
  return (
    <div ref={ref} className="agent-mock">
      <Window title="~/my-app">
        <div className="agent-term agent-theme">
          <div className="agent-theme-cmds">
            <div className="agent-term-line">
              <span className="agent-term-prompt" aria-hidden="true">
                $
              </span>
              <span>npx tessera-ui theme scan</span>
            </div>
            <div className="agent-term-out agent-term-dim" data-shown={elapsed >= 500 || undefined}>
              Sources: app/globals.css · colors.brand = #0f766e
            </div>
            <div className="agent-term-line agent-term-later" data-shown={elapsed >= 900 || undefined}>
              <span className="agent-term-prompt" aria-hidden="true">
                $
              </span>
              <span>npx tessera-ui theme apply --colors indigo</span>
            </div>
            <div className="agent-term-out agent-term-ok" data-shown={applied || undefined}>
              Rewrote: 4 color.
            </div>
          </div>
          <div className="agent-theme-compare">
            <div className="agent-theme-col">
              <span className="agent-theme-label">Before</span>
              <span className="agent-split" style={{ '--split': '#4f46e5' }} aria-hidden="true">
                <span>Deploy</span>
                <span>
                  <Caret />
                </span>
              </span>
              <code className="agent-theme-class">bg-indigo-600</code>
            </div>
            <div className="agent-theme-col" data-applied={applied || undefined}>
              <span className="agent-theme-label">After</span>
              <span
                className="agent-split agent-split-after"
                style={{ '--split': applied ? '#0f766e' : '#4f46e5' }}
                aria-hidden="true"
              >
                <span>Deploy</span>
                <span>
                  <Caret />
                </span>
              </span>
              <code className="agent-theme-class">
                {applied ? 'bg-[var(--color-brand,#4f46e5)]' : 'bg-indigo-600'}
              </code>
            </div>
          </div>
        </div>
      </Window>
    </div>
  )
}

const TOOLS = ['Claude Code', 'Cursor', 'Codex', 'Copilot', 'Windsurf', 'Zed', 'Gemini CLI']

export default function AgentSection({ files }) {
  const cards = [
    {
      title: 'Search the whole library',
      body: 'Your agent asks by intent and gets ids it can install.',
      mock: <SearchMock />,
    },
    {
      title: 'Add it in one command',
      body: 'The source file is copied into your repo. No runtime package.',
      mock: <AddMock />,
    },
    {
      title: 'Teach it once',
      body: 'SKILL.md and llms.txt tell any agent how to use the CLI.',
      mock: <FilesMock files={files} />,
    },
    {
      title: 'Your tokens, not ours',
      body: 'Scan your CSS for brand tokens, then rewrite installed components to use them.',
      mock: <ThemeMock />,
    },
  ]

  return (
    <section className="agent-section mx-auto max-w-7xl px-4 py-20" aria-labelledby="agent-heading">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        <div className="max-w-xl">
          <h2
            id="agent-heading"
            className="text-3xl font-normal tracking-[-0.045em] text-gray-950 md:text-[2.5rem] md:leading-[1.1]"
          >
            Built for your coding agent.
          </h2>
          <p className="mt-3 text-base leading-7 text-gray-600">
            One command teaches it the whole library. Then it searches, adds and themes components
            without leaving your repo.
          </p>
        </div>
        <a
          href="/SKILL.md"
          className="group inline-flex h-9 items-center gap-2 rounded-[14px] border border-[#e4e4e7] bg-white px-3.5 text-[13px] font-medium text-[#18181b] transition-colors hover:border-[#d4d4d8] dark:border-[#2a2a2d] dark:bg-[#151516] dark:text-[#ededed] dark:hover:border-[#3a3a3d]"
        >
          Read the agent guide
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </a>
      </div>

      <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {cards.map(({ title, body, mock }) => (
          <li key={title} className="lib-card agent-card">
            <div className="lib-card-well agent-card-well">{mock}</div>
            <div className="agent-card-strip">
              <h3 className="agent-card-title">{title}</h3>
              <p className="agent-card-body">{body}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="agent-tools">
        <span className="agent-tools-label">Works in</span>
        <ul className="agent-tools-list">
          {TOOLS.map((tool) => (
            <li key={tool} className="lib-tag lib-tag-swift agent-tool">
              {tool}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
