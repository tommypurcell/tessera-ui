import LegalPage, { LegalLink, LegalSection, SupportEmailLink } from '../ui/LegalPage'

export const metadata = {
  title: 'Refund Policy',
  description: 'All Tessera Pro sales are final.',
  alternates: { canonical: '/refunds' },
}

export default function RefundsPage() {
  return (
    <LegalPage title="Refund Policy" description="All sales are final. Look through the live previews before you buy.">
      <LegalSection heading="All sales are final">
        <p>
          Tessera Pro is digital source code that you get right after you pay, so we do not give refunds. This applies to the Yearly plan and
          the Lifetime plan.
        </p>
        <p>
          The only exception is where the law where you live requires a refund. If you think that applies to you, email <SupportEmailLink />.
        </p>
      </LegalSection>

      <LegalSection heading="Try it before you buy">
        <p>
          Every Pro component and SwiftUI piece runs live on the site, with its description, when to use it, and its props. Check that a piece
          does what you need before you buy.
        </p>
      </LegalSection>

      <LegalSection heading="If something is wrong">
        <p>
          If you were charged twice, or you paid and did not get access to the private repository, email <SupportEmailLink /> from the address
          you used at checkout, with your GitHub username. We will fix it.
        </p>
      </LegalSection>

      <LegalSection heading="Cancelling a yearly plan">
        <p>
          You can cancel a yearly plan at any time to stop the next renewal. It stays active until the end of the year you paid for. Cancelling
          does not refund the current year.
        </p>
        <p>
          More in the <LegalLink href="/terms">Terms of Service</LegalLink>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
