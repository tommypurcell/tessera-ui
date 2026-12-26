import LegalPage, { LegalLink, LegalSection, SupportEmailLink } from '../ui/LegalPage'

export const metadata = {
  title: 'Refund Policy',
  description: 'Full refund within 14 days of payment for Tessera Pro.',
  alternates: { canonical: '/refunds' },
}

export default function RefundsPage() {
  return (
    <LegalPage title="Refund Policy" description="If Pro is not right for you, ask within 14 days and you get your money back.">
      <LegalSection heading="14-day full refund">
        <p>
          You can get a full refund within 14 days of payment. This applies to the Yearly plan and the Lifetime plan. No reason needed.
        </p>
      </LegalSection>

      <LegalSection heading="How to ask">
        <p>
          Email <SupportEmailLink /> from the address you used at checkout. Include your GitHub username. We will confirm and send the
          refund through Stripe.
        </p>
      </LegalSection>

      <LegalSection heading="What happens to your access">
        <p>
          A full refund removes your access to the private Pro repository. 
        </p>
        <p>A partial refund does not remove your access.</p>
      </LegalSection>

      <LegalSection heading="After 14 days">
        <p>
          After 14 days we do not give refunds, except where the law requires it.
        </p>
      </LegalSection>

      <LegalSection heading="Cancelling">
        <p>You can cancel a yearly plan at any time to stop the next renewal. Cancelling alone does not refund the current period.</p>
      </LegalSection>

      <LegalSection heading="How long it takes">
        <p>
          Stripe sends the refund to your original payment method. Your bank decides how fast it shows up. It can take several business days.
        </p>
        <p>
          More in the <LegalLink href="/terms">Terms of Service</LegalLink>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
