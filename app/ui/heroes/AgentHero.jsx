'use client'

import { useEffect, useRef } from 'react'

import LivePreview from '../LivePreview'
import HeroCopy from './HeroCopy'

const LOOP = 10000
const PROMPT = 'Add a monthly / yearly switch to our pricing card'
const SEARCH = 'npx tessera-ui search "pricing toggle"'
const INFO = 'npx tessera-ui info application-billing-toggle'
const ADD = 'npx tessera-ui add application-billing-toggle --variant billing-toggle-1'

// Real output of `tessera-ui search "pricing toggle"` (top three) and
// `tessera-ui info application-billing-toggle`, trimmed to fit.
const RESULTS = [
  {
    id: 'application-subscription-tier-toggle',
    text: 'Monthly/Annual toggle with a savings badge on Annual',
  },
  {
    id: 'application-billing-toggle',
    text: 'Gliding thumb, savings badge, price that rolls to the new amount',
  },
  {
    id: 'application-device-toggle-tile',
    text: 'Smart-home device tile grid with on/off switches',
  },
]
const USE_WHEN =
  'A pricing card lets people pick a billing period and should show the price and savings for it immediately.'
const AVOID_WHEN = 'There are more than three periods or plans.'

// The script, in ms from the start of the loop. Everything is derived from
// the elapsed time, so pausing or jumping never leaves a half-done state.
const typing = [
  { key: 'prompt', text: PROMPT, at: 150, duration: 850 },
  { key: 'search', text: SEARCH, at: 1150, duration: 420 },
  { key: 'info', text: INFO, at: 2600, duration: 400 },
  { key: 'add', text: ADD, at: 4050, duration: 600 },
]
const steps = {
  'search-line': 1100,
  'result-0': 1700,
  'result-1': 1800,
  'result-2': 1900,
  'info-line': 2550,
  'rule-use': 3150,
  'rule-avoid': 3400,
  'add-line': 4000,
  'add-out': 4800,
  mount: 5100,
}
const PICK_AT = 2300
const YEARLY_AT = 6600
// When the script lands on the finished, idle state (also the reduced-motion view).
const REST_AT = 6800

// Hero B, "Agent builds it": copy on the left; on the right a scripted agent
// session searches the registry, reads the when-to-use rules, installs the
// billing toggle and the live component lands in the preview, then idles so
// you can use it. Hovering the preview pauses the loop.
export default function AgentHero({ total, tile }) {
  const rootReference = useRef(null)

  useEffect(() => {
    const root = rootReference.current
    if (!root) {
      return undefined
    }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const q = (selector) => root.querySelector(selector)
    const typed = Object.fromEntries(typing.map(({ key }) => [key, q(`[data-type="${key}"]`)]))
    const carets = Object.fromEntries(typing.map(({ key }) => [key, q(`[data-caret="${key}"]`)]))
    const stepElements = Object.entries(steps).map(([key, at]) => [
      root.querySelectorAll(`[data-step="${key}"]`),
      at,
    ])
    const rows = [...root.querySelectorAll('[data-row]')]
    const progress = q('[data-progress]')
    const sweep = q('.agent-sweep')

    const clickInPreview = (label) => {
      const doc = root.querySelector('iframe')?.contentDocument
      const button = [...(doc?.querySelectorAll('[role="radio"]') ?? [])].find((element) =>
        element.textContent.trim().startsWith(label),
      )
      if (button && button.getAttribute('aria-checked') !== 'true') {
        button.click()
      }
    }

    let last = -1
    const render = (t) => {
      for (const { key, text, at, duration } of typing) {
        const count =
          t < at ? 0 : Math.min(text.length, Math.ceil(((t - at) / duration) * text.length))
        if (typed[key].textContent.length !== count) {
          typed[key].textContent = text.slice(0, count)
        }
        const typingNow = t >= at - 150 && count < text.length
        carets[key].hidden = !typingNow
      }
      for (const [elements, at] of stepElements) {
        elements.forEach((element) => element.toggleAttribute('data-on', t >= at))
      }
      rows.forEach((row, index) => {
        row.toggleAttribute('data-picked', t >= PICK_AT && index === 1)
        row.toggleAttribute('data-dim', t >= PICK_AT && index !== 1)
      })
      // One-off effects fire when the timeline crosses their moment.
      if (last < steps.mount && t >= steps.mount && !reduced) {
        sweep.removeAttribute('data-on')
        void sweep.offsetWidth
        sweep.setAttribute('data-on', '')
      }
      if (last < YEARLY_AT && t >= YEARLY_AT) {
        clickInPreview('Yearly')
      }
      if (t < last) {
        // Loop restarted: put the component back to monthly while it is hidden.
        clickInPreview('Monthly')
      }
      last = t
    }

    if (reduced) {
      render(REST_AT)
      // The preview loads after mount; flip to yearly once it can.
      const timer = setTimeout(() => clickInPreview('Yearly'), 1500)
      return () => clearTimeout(timer)
    }

    // Start a beat in, so the prompt is already typing on the first frame.
    let elapsed = 200
    let previous = performance.now()
    let paused = false
    let visible = true
    let frame = 0
    const tick = (now) => {
      const delta = Math.min(now - previous, 100)
      previous = now
      if (!paused && visible) {
        elapsed = (elapsed + delta) % LOOP
        render(elapsed)
        progress.style.transform = `scaleX(${(elapsed / LOOP).toFixed(4)})`
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    const stage = q('[data-stage]')
    const pause = () => {
      paused = true
      root.setAttribute('data-paused', '')
    }
    const resume = () => {
      paused = false
      root.removeAttribute('data-paused')
    }
    stage.addEventListener('pointerenter', pause)
    stage.addEventListener('pointerleave', resume)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    observer.observe(root)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      stage.removeEventListener('pointerenter', pause)
      stage.removeEventListener('pointerleave', resume)
    }
  }, [])

  const prompt = <span className="text-[#2563eb] select-none dark:text-[#60a5fa]">$ </span>

  return (
    <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 pt-14 pb-6 lg:min-h-[clamp(640px,calc(100svh-64px),820px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14 lg:pt-6">
      <HeroCopy
        total={total}
        headlineClassName="text-[2.5rem] leading-[1.04] sm:text-6xl lg:text-[64px] lg:leading-[1.0]"
      />

      <div
        ref={rootReference}
        className="agent-panel-wrap hero-rise"
        style={{ '--rise-delay': '120ms' }}
      >
        <div className="agent-aura" />
        <div
          className="agent-panel relative overflow-hidden"
          aria-label="Scripted demo: an agent finds, checks and installs the billing toggle"
        >
          <div className="flex h-11 items-center gap-2 border-b border-gray-200 px-4 dark:border-[#232326]">
            <span className="size-2.5 rounded-full bg-gray-200 dark:bg-[#2c2c30]" />
            <span className="size-2.5 rounded-full bg-gray-200 dark:bg-[#2c2c30]" />
            <span className="size-2.5 rounded-full bg-gray-200 dark:bg-[#2c2c30]" />
            <span className="ml-2 font-mono text-xs text-gray-500">agent · acme-saas</span>
            <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-gray-500">
              <span className="size-1.5 rounded-full bg-[#2563eb] dark:bg-[#60a5fa]" />
              Tessera CLI
            </span>
          </div>

          <div className="h-[348px] overflow-hidden px-5 pt-4 font-mono text-[12.5px] leading-[1.6] text-gray-700 max-sm:h-[392px] max-sm:px-4 max-sm:text-[11px] dark:text-[#b4b4b8]">
            <div className="flex items-start gap-2.5 rounded-xl bg-gray-100 px-3 py-2 font-sans text-[13.5px] text-gray-950 dark:bg-[#1c1c1f]">
              <span className="mt-0.5 shrink-0 text-[11px] font-medium tracking-wide text-gray-500 uppercase">
                You
              </span>
              <span className="min-h-[1.45em]">
                <span data-type="prompt" />
                <span data-caret="prompt" className="agent-caret" hidden />
              </span>
            </div>

            <p className="agent-step mt-3 truncate" data-step="search-line">
              {prompt}
              <span data-type="search" />
              <span data-caret="search" className="agent-caret" hidden />
            </p>
            <ol className="mt-1.5 space-y-1">
              {RESULTS.map(({ id, text }, index) => (
                <li
                  key={id}
                  data-row
                  data-step={`result-${index}`}
                  className="agent-step agent-row flex items-baseline gap-2 truncate rounded-lg border border-transparent px-2 py-0.5"
                >
                  <span className="text-gray-400">{index + 1}.</span>
                  <span className="text-gray-950">{id.replace('application-', '')}</span>
                  <span className="truncate font-sans text-[12px] text-gray-500">{text}</span>
                </li>
              ))}
            </ol>

            <p className="agent-step mt-3 truncate" data-step="info-line">
              {prompt}
              <span data-type="info" />
              <span data-caret="info" className="agent-caret" hidden />
            </p>
            <div className="mt-1.5 grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-1 pl-2 font-sans text-[12.5px] leading-[1.45] max-sm:text-[11.5px]">
              <span
                className="agent-step font-mono text-[11px] font-medium text-[#2563eb] uppercase dark:text-[#60a5fa]"
                data-step="rule-use"
              >
                Use
              </span>
              <span className="agent-step text-gray-950" data-step="rule-use">
                {USE_WHEN} <span className="text-[#2563eb] dark:text-[#60a5fa]">✓ matches</span>
              </span>
              <span
                className="agent-step font-mono text-[11px] font-medium text-gray-500 uppercase"
                data-step="rule-avoid"
              >
                Avoid
              </span>
              <span className="agent-step text-gray-600" data-step="rule-avoid">
                {AVOID_WHEN} <span className="text-gray-500">Two periods, ok.</span>
              </span>
            </div>

            <p className="agent-step mt-3 truncate" data-step="add-line">
              {prompt}
              <span data-type="add" />
              <span data-caret="add" className="agent-caret" hidden />
            </p>
            <p className="agent-step truncate text-gray-500" data-step="add-out">
              <span className="text-[#2563eb] dark:text-[#60a5fa]">✓</span> Copy:
              billing-toggle-1.tsx → components/ui/billing-toggle-1.tsx
            </p>
          </div>

          <div
            data-stage
            className="agent-stage relative flex h-[268px] items-center justify-center border-t border-gray-200 bg-gray-50 dark:border-[#232326] dark:bg-[#0f0f11]"
          >
            <span className="absolute top-3 left-4 font-mono text-[11px] text-gray-400">
              pricing.tsx · preview
            </span>
            <span className="agent-hint absolute top-3 right-4 text-[11px] text-gray-400">
              Try it
            </span>
            <div
              className="agent-ghost absolute h-[228px] w-[300px] rounded-2xl border border-dashed border-gray-300 dark:border-[#2c2c30]"
              data-step="mount"
            />
            <div
              className="agent-mount relative h-[228px] w-[300px] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-[0_20px_40px_-24px_rgb(15_23_42/0.35)] dark:border-[#2a2a2e] dark:bg-[#161618]"
              data-step="mount"
            >
              <LivePreview
                example={tile.example}
                thumbnails={tile.thumbnails}
                title={tile.title}
                bare
              />
              <div className="agent-sweep" />
            </div>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-[2px] bg-transparent">
            <div
              data-progress
              className="h-full origin-left scale-x-0 bg-[#2563eb]/60 dark:bg-[#60a5fa]/60"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
