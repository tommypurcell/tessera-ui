'use client'

import { useRef } from 'react'

import LivePreview from '../LivePreview'
import useAgentScript from './useAgentScript'

// Second section of /hero-d and /hero-e: the scripted agent session from
// hero B (real CLI commands, real search results, real rules) beside a step
// list that follows it. `variant` only switches the stylesheet (crafted.css).
export default function AgentDemo({ variant, tile, results, rules, heading, intro }) {
  const rootReference = useRef(null)
  useAgentScript(rootReference)
  const prompt = <span className="demo-prompt select-none">$ </span>
  const stepsList = [
    {
      phase: 'search',
      title: 'Search by intent',
      text: 'It asks the registry for what it needs, in plain words.',
      code: 'tessera-ui search "pricing toggle"',
    },
    {
      phase: 'rules',
      title: 'Read the rules',
      text: 'Every component says when to use it and when not to.',
      code: 'tessera-ui info <id>',
    },
    {
      phase: 'install',
      title: 'Install the source',
      text: 'The file lands in your project. It is yours to edit.',
      code: 'tessera-ui add <id>',
    },
  ]

  return (
    <section id="how-it-picks" className={`demo demo--${variant}`} aria-labelledby={`demo-title-${variant}`}>
      <div ref={rootReference} className="demo-grid" data-phase="prompt">
        <div className="demo-copy">
          <p className="demo-eyebrow">
            <span className="demo-eyebrow-index">02</span> How the pick works
          </p>
          <h2 id={`demo-title-${variant}`} className="demo-title">
            {heading}
          </h2>
          <p className="demo-intro">{intro}</p>
          <ol className="demo-steps">
            {stepsList.map(({ phase, title, text, code }, index) => (
              <li key={phase} className="demo-step" data-for={phase}>
                <span className="demo-step-number">{index + 1}</span>
                <div>
                  <h3 className="demo-step-title">{title}</h3>
                  <p className="demo-step-text">{text}</p>
                  <code className="demo-step-code">{code}</code>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div
          className="demo-panel"
          aria-label="Scripted demo: an agent finds, checks and installs the billing toggle"
        >
          <div className="demo-bar">
            <span className="demo-bar-title">agent · acme-saas</span>
            <span className="demo-bar-status">
              <span className="demo-dot" /> tessera-ui 0.1.7
            </span>
          </div>
          <div className="demo-log">
            <div className="demo-you">
              <span className="demo-you-label">You</span>
              <span className="min-h-[1.45em]">
                <span data-type="prompt" />
                <span data-caret="prompt" className="demo-caret" hidden />
              </span>
            </div>
            <p className="demo-line" data-step="search-line">
              {prompt}
              <span data-type="search" />
              <span data-caret="search" className="demo-caret" hidden />
            </p>
            <ol className="demo-results">
              {results.map(({ id, text }, index) => (
                <li key={id} data-row data-step={`result-${index}`} className="demo-line demo-row">
                  <span className="demo-muted">{index + 1}.</span>
                  <span className="demo-strong">{id.replace('application-', '')}</span>
                  <span className="demo-row-text">{text}</span>
                </li>
              ))}
            </ol>
            <p className="demo-line" data-step="info-line">
              {prompt}
              <span data-type="info" />
              <span data-caret="info" className="demo-caret" hidden />
            </p>
            <dl className="demo-rules">
              <dt className="demo-line demo-rule-key demo-rule-key--use" data-step="rule-use">
                Use when
              </dt>
              <dd className="demo-line demo-strong" data-step="rule-use">
                {rules.useWhen[0]} <span className="demo-check">✓ matches</span>
              </dd>
              <dt className="demo-line demo-rule-key" data-step="rule-avoid">
                Avoid when
              </dt>
              <dd className="demo-line" data-step="rule-avoid">
                {rules.avoidWhen[0].split(';')[0]}. <span className="demo-muted">Two periods, ok.</span>
              </dd>
            </dl>
            <p className="demo-line" data-step="add-line">
              {prompt}
              <span data-type="add" />
              <span data-caret="add" className="demo-caret" hidden />
            </p>
            <p className="demo-line demo-muted" data-step="add-out">
              <span className="demo-check">✓</span> components/ui/billing-toggle-1.tsx
            </p>
          </div>
          <div data-stage className="demo-stage">
            <span className="demo-stage-label">pricing.tsx · live</span>
            <span className="demo-stage-hint">Try it</span>
            <div className="demo-ghost" data-step="mount" />
            <div className="demo-mount" data-step="mount">
              <LivePreview example={tile.example} thumbnails={tile.thumbnails} title={tile.title} bare />
              <div className="demo-sweep" data-sweep />
            </div>
          </div>
          <div className="demo-progress-track">
            <div data-progress className="demo-progress" />
          </div>
        </div>
      </div>
    </section>
  )
}
