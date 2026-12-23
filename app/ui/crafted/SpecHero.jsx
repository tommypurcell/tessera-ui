'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'

import LivePreview from '../LivePreview'
import CopyLine from './CopyLine'

// D, "Spec sheet": the homepage as a printed specimen page. A serif headline
// set big and interlocked with the product: one real component pinned like a
// figure, with its own registry rules drawn out as numbered callouts. Once
// the page has settled, an agent cursor flips the live toggle to Yearly,
// then everything goes still and the component is yours to use.
const lines = [
  { words: ['Components', 'your', 'coding'] },
  { words: ['agent', 'knows'] },
  { words: ['when', 'to', 'use.'], accent: 0 },
]

export default function SpecHero({ facts, version, tile, rules }) {
  const figureReference = useRef(null)
  const cursorReference = useRef(null)

  useEffect(() => {
    const figure = figureReference.current
    const cursor = cursorReference.current
    if (!figure || !cursor) {
      return undefined
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }
    let cancelled = false
    const timers = []
    const wait = (ms) => new Promise((resolve) => timers.push(setTimeout(resolve, ms)))
    const findYearly = () => {
      const frame = figure.querySelector('iframe')
      const doc = frame?.contentDocument
      const button = [...(doc?.querySelectorAll('[role="radio"]') ?? [])].find((element) =>
        element.textContent.trim().startsWith('Yearly'),
      )
      if (!button) {
        return null
      }
      const frameBox = frame.getBoundingClientRect()
      const scale = frameBox.width / frame.offsetWidth
      const box = button.getBoundingClientRect()
      const figureBox = figure.getBoundingClientRect()
      return {
        button,
        x: frameBox.left - figureBox.left + (box.left + box.width * 0.55) * scale,
        y: frameBox.top - figureBox.top + (box.top + box.height * 0.6) * scale,
      }
    }
    const run = async () => {
      await wait(1900)
      let target = findYearly()
      for (let tries = 0; !target && tries < 20 && !cancelled; tries++) {
        await wait(150)
        target = findYearly()
      }
      if (!target || cancelled) {
        return
      }
      const start = { x: figure.clientWidth * 0.92, y: figure.clientHeight * 1.02 }
      cursor.style.transform = `translate(${start.x}px, ${start.y}px)`
      cursor.dataset.state = 'in'
      await wait(60)
      cursor.style.transition = 'transform 900ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms'
      cursor.style.transform = `translate(${target.x}px, ${target.y}px)`
      await wait(950)
      cursor.dataset.state = 'press'
      await wait(140)
      if (target.button.getAttribute('aria-checked') !== 'true') {
        target.button.click()
      }
      cursor.dataset.state = 'in'
      await wait(900)
      cursor.style.transform = `translate(${target.x + 70}px, ${target.y + 54}px)`
      cursor.dataset.state = 'out'
    }
    // Run once, the first time the figure is on screen.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect()
          run()
        }
      },
      { threshold: 0.6 },
    )
    observer.observe(figure)
    return () => {
      cancelled = true
      observer.disconnect()
      timers.forEach(clearTimeout)
    }
  }, [])

  const notes = [
    { label: 'Use when', text: rules.useWhen[0].replace(/ or checkout step/, '').split(' and should')[0] + '.' },
    { label: 'Avoid when', text: `${rules.avoidWhen[0].split(';')[0]}.` },
    { label: 'Access', text: 'A radiogroup: arrow keys, Home and End move the choice.' },
  ]

  return (
    <section className="spec" aria-labelledby="spec-title">
      <div className="spec-grain" aria-hidden="true" />
      <div className="spec-inner">
        <dl className="spec-mast">
          <div>
            <dt>Version</dt>
            <dd>{version}</dd>
          </div>
          <div>
            <dt>Entries</dt>
            <dd>{facts.components} components</dd>
          </div>
          <div>
            <dt>With rules</dt>
            <dd>
              {facts.withRules} of {facts.components}
            </dd>
          </div>
          <div className="spec-mast-wide">
            <dt>Ships as</dt>
            <dd>HTML, JSX, TSX</dd>
          </div>
          <div>
            <dt>License</dt>
            <dd>MIT, free</dd>
          </div>
        </dl>

        <h1 id="spec-title" className="spec-title" aria-label="Components your coding agent knows when to use.">
          {lines.map(({ words, accent }, lineIndex) => (
            <span key={lineIndex} className="spec-line" aria-hidden="true">
              <span className="spec-line-inner" style={{ '--line': lineIndex }}>
                {words.map((word, index) => {
                  return (
                    <span key={word} className={index === accent ? 'spec-accent' : undefined}>
                      {word}
                      {index < words.length - 1 ? ' ' : ''}
                    </span>
                  )
                })}
              </span>
            </span>
          ))}
        </h1>

        <div className="spec-foot">
          <p className="spec-sub">
            {facts.components} Tailwind components. Each one ships rules for when to use it and
            when not to, and your agent reads them before it picks.
          </p>
          <div className="spec-actions">
            <Link href="/components" className="spec-cta">
              <span className="spec-cta-label">Browse all {facts.components} components</span>
              <span className="spec-cta-arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M4 12h15M13 6l6 6-6 6" />
                </svg>
              </span>
            </Link>
            <CopyLine command="npx tessera-ui@latest init" className="spec-copy" />
          </div>
        </div>

        <figure className="spec-figure" ref={figureReference}>
          <div className="spec-plate">
            <span className="spec-crop spec-crop--tl" aria-hidden="true" />
            <span className="spec-crop spec-crop--tr" aria-hidden="true" />
            <span className="spec-crop spec-crop--bl" aria-hidden="true" />
            <span className="spec-crop spec-crop--br" aria-hidden="true" />
            <div className="spec-card">
              <LivePreview example={tile.example} thumbnails={tile.thumbnails} title={tile.title} bare />
            </div>
          </div>
          <ol className="spec-notes">
            {notes.map(({ label, text }, index) => (
              <li key={label} className="spec-note" style={{ '--note': index }}>
                <span className="spec-note-line" aria-hidden="true" />
                <span className="spec-note-number">{index + 1}</span>
                <span className="spec-note-label">{label}</span>
                <span className="spec-note-text">{text}</span>
              </li>
            ))}
          </ol>
          <figcaption className="spec-caption">
            <span>Fig. 1</span>
            <span>{rules.id}</span>
            <span>{rules.variants} variants, live</span>
          </figcaption>
          <div ref={cursorReference} className="spec-cursor" data-state="idle" aria-hidden="true">
            <svg viewBox="0 0 20 20" width="20" height="20">
              <path d="M3 2l13 7.2-5.6 1.3L8 16z" fill="currentColor" stroke="var(--paper)" strokeWidth="1.2" strokeLinejoin="round" />
            </svg>
            <span className="spec-cursor-tag">agent</span>
          </div>
        </figure>
        <p className="spec-folio">
          <a href="#how-it-picks">02 How the pick works ↓</a>
          <span>Free · MIT · No account</span>
        </p>
      </div>
    </section>
  )
}
