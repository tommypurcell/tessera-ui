import Link from 'next/link'

import { getTierCounts } from '../../src/lib/content'
import { getIosPieces } from '../../src/lib/ios-registry'
import PricingCards from './PricingCards'
import './pricing.css'

export const metadata = {
  title: 'Pricing',
  description: 'Tessera UI is free and MIT. Pro adds agent-grade components with React + Tailwind source you keep.',
  alternates: { canonical: '/pricing' },
}

export default function PricingPage() {
  const tiers = getTierCounts()
  const iosPieces = getIosPieces()
  const iosPro = iosPieces.filter((piece) => piece.tier === 'pro').length
  const counts = { ...tiers, ios: iosPieces.length, iosPro, iosFree: iosPieces.length - iosPro }

  const compare = [
    ['Components', `${counts.free}`, `${counts.total}`],
    ['SwiftUI pieces', `${counts.iosFree}`, `${counts.ios}`],
    ['Pro pieces', '—', `${counts.pro + counts.iosPro}, plus every new one`],
    ['Updates', 'Free pieces as they ship', 'Free and Pro pieces as they ship'],
    ['Licence', 'MIT', 'MIT core, Pro for commercial use'],
    ['Support', 'GitHub issues', 'GitHub issues'],
  ]

  return (
    <main id="main-content" className="pricing">
      <header className="pr-hero">
        <h1>Own every Pro piece.</h1>
        <p>
          The core library is free and MIT. Pro adds {counts.pro} agent-grade components and {counts.iosPro} SwiftUI pieces, with source you keep.
        </p>
      </header>

      <PricingCards counts={counts} />

      <section className="pr-section" aria-labelledby="pr-compare">
        <h2 id="pr-compare">Compare</h2>
        <div className="pr-table-wrap">
          <table className="pr-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Feature</span>
                </th>
                <th scope="col">Free</th>
                <th scope="col">Pro</th>
              </tr>
            </thead>
            <tbody>
              {compare.map(([label, free, pro]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{free}</td>
                  <td>{pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="pr-section" aria-labelledby="pr-faq">
        <h2 id="pr-faq">Questions</h2>
        <div className="pr-faq">
          <details>
            <summary>What is Pro?</summary>
            <p>
              {counts.pro} more advanced components on top of the free library: the agent-grade pieces. They install with the same CLI,
              read the same theme tokens, and come with the same docs your coding agent reads.
            </p>
          </details>
          <details>
            <summary>Do I keep the source?</summary>
            <p>
              Yes. The CLI copies the React + Tailwind source into your project. It is your code to edit and ship, and it stays yours if
              you cancel. A yearly plan adds new Pro pieces while it is active.
            </p>
          </details>
          <details>
            {/* TODO Tommy: confirm one licence = one developer, and whether a team plan is coming. */}
            <summary>Is there a team licence?</summary>
            <p>
              Not yet. A licence covers one developer. If your team needs Pro, open an issue on{' '}
              <a href="https://github.com/tommypurcell/tessera-ui">GitHub</a> and we will set it up.
            </p>
          </details>
          <details>
            {/* TODO Tommy: confirm the refund window (14 days assumed). */}
            <summary>Can I get a refund?</summary>
            <p>Yes. If Pro is not right for you, ask within 14 days of paying for a full refund.</p>
          </details>
          <details>
            <summary>Does the CLI work with Pro?</summary>
            <p>
              Yes. <code>npx tessera-ui@latest add &lt;id&gt;</code> installs Pro components the same way as free ones, and{' '}
              <code>tessera-ui theme</code> maps them to your tokens.
            </p>
          </details>
          <details>
            {/* TODO Tommy: set the date or trigger for the end of the free preview. */}
            <summary>When does Pro stop being free?</summary>
            <p>
              When checkout opens. Until then every Pro component is free to add, and anything you add stays yours.{' '}
              <Link href="/components">Browse components</Link>.
            </p>
          </details>
        </div>
      </section>
    </main>
  )
}
