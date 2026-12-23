'use client'

import { useEffect } from 'react'

// The scripted agent session from hero B, as a hook so the crafted
// directions (/hero-d, /hero-e) can give it their own markup. The markup
// provides [data-type], [data-caret], [data-step], [data-row], [data-stage],
// optional [data-progress] and an iframe (the live component).
// Everything is derived from the elapsed time, so pausing or jumping never
// leaves a half-done state. The root also gets data-phase, for step lists.
export const AGENT_LOOP = 10000
export const AGENT_TEXT = {
  prompt: 'Add a monthly / yearly switch to our pricing card',
  search: 'npx tessera-ui search "pricing toggle"',
  info: 'npx tessera-ui info application-billing-toggle',
  add: 'npx tessera-ui add application-billing-toggle',
}
const typing = [
  { key: 'prompt', at: 150, duration: 850 },
  { key: 'search', at: 1150, duration: 420 },
  { key: 'info', at: 2600, duration: 400 },
  { key: 'add', at: 4050, duration: 600 },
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
const phases = [
  ['search', 1100],
  ['rules', 2550],
  ['install', 4000],
  ['done', 5100],
]
const PICK_AT = 2300
const YEARLY_AT = 6600
const REST_AT = 6800

export default function useAgentScript(rootReference) {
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
    const sweep = q('[data-sweep]')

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
      for (const { key, at, duration } of typing) {
        const text = AGENT_TEXT[key]
        const count =
          t < at ? 0 : Math.min(text.length, Math.ceil(((t - at) / duration) * text.length))
        if (typed[key] && typed[key].textContent.length !== count) {
          typed[key].textContent = text.slice(0, count)
        }
        if (carets[key]) {
          carets[key].hidden = !(t >= at - 150 && count < text.length)
        }
      }
      for (const [elements, at] of stepElements) {
        elements.forEach((element) => element.toggleAttribute('data-on', t >= at))
      }
      rows.forEach((row, index) => {
        row.toggleAttribute('data-picked', t >= PICK_AT && index === 1)
        row.toggleAttribute('data-dim', t >= PICK_AT && index !== 1)
      })
      const phase = phases.filter(([, at]) => t >= at).pop()?.[0] ?? 'prompt'
      if (root.dataset.phase !== phase) {
        root.dataset.phase = phase
      }
      if (sweep && last < steps.mount && t >= steps.mount && !reduced) {
        sweep.removeAttribute('data-on')
        void sweep.offsetWidth
        sweep.setAttribute('data-on', '')
      }
      if (last < YEARLY_AT && t >= YEARLY_AT) {
        clickInPreview('Yearly')
      }
      if (t < last) {
        clickInPreview('Monthly')
      }
      last = t
    }

    if (reduced) {
      render(REST_AT)
      const timer = setTimeout(() => clickInPreview('Yearly'), 1500)
      return () => clearTimeout(timer)
    }

    // Until it is first seen, show the finished state (no-JS, full-page
    // captures, readers who jump here). On first view it restarts a beat in.
    let elapsed = 200
    let previous = performance.now()
    let paused = false
    let visible = false
    let seen = false
    let frame = 0
    render(REST_AT)
    const tick = (now) => {
      const delta = Math.max(0, Math.min(now - previous, 100))
      previous = now
      if (!paused && visible) {
        elapsed = (elapsed + delta) % AGENT_LOOP
        render(elapsed)
        if (progress) {
          progress.style.transform = `scaleX(${(elapsed / AGENT_LOOP).toFixed(4)})`
        }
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
    stage?.addEventListener('pointerenter', pause)
    stage?.addEventListener('pointerleave', resume)
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible && !seen) {
          seen = true
          elapsed = 200
          render(0)
        }
      },
      { threshold: 0.35 },
    )
    observer.observe(root)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      stage?.removeEventListener('pointerenter', pause)
      stage?.removeEventListener('pointerleave', resume)
    }
  }, [rootReference])
}
