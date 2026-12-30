import Link from 'next/link'

import '../../pricing/pricing.css'
import ProToken from './ProToken'
import TrackPurchase from './TrackPurchase'

export const metadata = {
  title: 'Thank you',
  description: 'Your Tessera Pro purchase went through.',
  robots: { index: false },
}

// Stripe sends buyers here after paying (see docs/pro-funnel.md).
export default function ThanksPage() {
  return (
    <main id="main-content" className="pricing pr-thanks">
      <TrackPurchase />
      <header className="pr-hero">
        <h1>You have Pro.</h1>
        <p>
          Thank you. Stripe has emailed your receipt. Your Pro token is below, and the GitHub
          username you gave at checkout gets access to the Pro repo, usually within a day.
        </p>
      </header>
      <ProToken />
      <div className="pr-thanks-actions">
        <Link href="/pro" className="pr-cta pr-cta--solid">
          Browse Pro components
        </Link>
        <Link href="/components" className="pr-cta">
          All components
        </Link>
      </div>
      <p className="pr-preview-note">
        Something wrong? Open an issue on{' '}
        <a href="https://github.com/tommypurcell/tessera-ui/issues">GitHub</a>.
      </p>
    </main>
  )
}
