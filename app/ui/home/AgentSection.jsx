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

// Terminal text wraps between words only: each word is its own box, so a
// narrow window never splits `--yes` or a file path at a hyphen. A word
// longer than the line still wraps inside its box.
function Words({ text }) {
  return text.split(' ').map((word, index) => (
    <span key={index}>
      {index > 0 && ' '}
      <span className="agent-word">{word}</span>
    </span>
  ))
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
        <Words text={shown} />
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

function FlowMock() {
  // One terminal, one story: search by intent, then add the pick. Plays once
  // when it scrolls into view; reduced motion shows the finished state.
  const ref = useRef(null)
  const searchEnd = SEARCH_COMMAND.length * TYPE_MS
  const rowsEnd = searchEnd + 300 + SEARCH_RESULTS.length * 140 + 200
  const addStart = rowsEnd + 700
  const addEnd = addStart + ADD_COMMAND.length * 18
  const elapsed = usePlayOnce(ref, addEnd + 300 + ADD_LINES.length * LINE_MS)
  const typed = Math.floor(elapsed / TYPE_MS)
  const rows = Math.max(0, Math.floor((elapsed - searchEnd - 300) / 140) + 1)
  const addTyped = elapsed >= addStart ? Math.floor((elapsed - addStart) / 18) : 0
  const lines = Math.max(0, Math.floor((elapsed - addEnd - 300) / LINE_MS) + 1)
  return (
    <div ref={ref} className="agent-mock agent-flow">
      <Window title="~/my-app">
        <div className="agent-term" aria-label={`${SEARCH_COMMAND}, ${SEARCH_TOTAL} results, then ${ADD_COMMAND}`}>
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
          <div className="agent-flow-add" data-shown={elapsed >= addStart || undefined}>
            <Prompt command={ADD_COMMAND} typed={addTyped} />
            <div className="agent-add-lines">
              {ADD_LINES.map(({ text, tone }, index) => (
                <div
                  key={text}
                  className={`agent-term-out ${tone ? `agent-term-${tone}` : ''}`}
                  data-shown={index < lines || undefined}
                >
                  <Words text={text} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </Window>
    </div>
  )
}

const TOOLS = ['Claude Code', 'Cursor', 'Codex', 'Copilot', 'Windsurf', 'Zed', 'Gemini CLI']

const STEPS = [
  ['Teach it once', 'npx tessera-ui@latest init writes the config; SKILL.md and llms.txt do the rest.'],
  ['Search by intent', 'It asks for what it needs and gets ids it can install.'],
  ['Add in one command', 'The source lands in your repo. Yours to edit, no runtime package.'],
]

export default function AgentSection() {
  return (
    <section className="agent-section mx-auto max-w-7xl px-4 py-12 md:py-20" aria-labelledby="agent-heading">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <h2
            id="agent-heading"
            className="text-3xl font-normal tracking-[-0.045em] text-gray-950 md:text-[2.5rem] md:leading-[1.1]"
          >
            Built for your coding agent.
          </h2>
          <p className="mt-3 max-w-md text-base leading-7 text-gray-600">
            One command teaches it the whole library. Then it searches and adds components without
            leaving your repo.
          </p>
          <ol className="agent-steps mt-8">
            {STEPS.map(([title, body], index) => (
              <li key={title} className="agent-step">
                <span className="agent-step-n border-gray-200 text-gray-500" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h3 className="agent-step-title text-gray-950">{title}</h3>
                  <p className="agent-step-body text-gray-600">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <a
            href="/SKILL.md"
            className="group mt-8 inline-flex h-10 items-center gap-2 rounded-[14px] border border-[#e4e4e7] bg-white px-4 text-[14px] font-medium text-[#18181b] transition-colors hover:border-[#d4d4d8] dark:border-[#2a2a2d] dark:bg-[#151516] dark:text-[#ededed] dark:hover:border-[#3a3a3d]"
          >
            Read the agent guide
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </a>
          <div className="agent-tools mt-8">
            <span className="agent-tools-label">Works in</span>
            <ul className="agent-tools-list">
              {TOOLS.map((tool) => (
                <li key={tool} className="lib-tag lib-tag-swift agent-tool">
                  {tool}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="lib-card agent-card agent-card--flow">
          <div className="lib-card-well agent-card-well">
            <FlowMock />
          </div>
        </div>
      </div>
    </section>
  )
}
