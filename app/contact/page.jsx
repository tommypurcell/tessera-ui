import LegalPage, { ISSUES_URL, LegalLink, LegalSection, SupportEmailLink } from '../ui/LegalPage'

export const metadata = {
  title: 'Contact',
  description: 'How to reach Tessera UI for support, Pro access, privacy requests, and team pricing.',
  alternates: { canonical: '/contact' },
}

export default function ContactPage() {
  return (
    <LegalPage title="Contact" description="Questions, bugs, Pro access, or team pricing. Here is how to reach us.">
      <LegalSection heading="Email">
        <p>
          <SupportEmailLink />
        </p>
        <p>
          Use email for Pro access problems, billing mistakes, privacy requests, and team pricing. If you bought Pro, write from the address you used at
          checkout and include your GitHub username.
        </p>
      </LegalSection>

      <LegalSection heading="GitHub issues">
        <p>
          For bugs and feature requests, open an issue at <LegalLink href={ISSUES_URL}>{ISSUES_URL}</LegalLink>.
        </p>
      </LegalSection>

      <LegalSection heading="Related pages">
        <p>
          <LegalLink href="/terms">Terms</LegalLink>, <LegalLink href="/privacy">Privacy</LegalLink>,{' '}
          <LegalLink href="/refunds">Refund Policy</LegalLink>, <LegalLink href="/license">License</LegalLink>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
