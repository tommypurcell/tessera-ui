import Link from 'next/link'

import '../../pricing/pricing.css'

export const metadata = {
  title: 'Thank you',
  description: 'Your Tessera Pro purchase went through.',
  robots: { index: false },
}

// Stripe sends buyers here after paying (see scripts/stripe-setup.mjs).
export default function ThanksPage() {
  return (
    <main id="main-content" className="pricing">
      <header className="pr-hero">
        <h1>You have Pro.</h1>
        <p>
          Thank you. Stripe has emailed your receipt. Pro access goes to the GitHub username you
          gave at checkout, usually within a day.
        </p>
      </header>
      <p className="pr-preview-note">
        Something wrong? Open an issue on{' '}
        <a href="https://github.com/tommypurcell/tessera-ui">GitHub</a>.{' '}
        <Link href="/components">Browse components</Link>.
      </p>
    </main>
  )
}
