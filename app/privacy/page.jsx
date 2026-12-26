import LegalPage, { LegalLink, LegalList, LegalSection, SupportEmailLink } from '../ui/LegalPage'

export const metadata = {
  title: 'Privacy Policy',
  description: 'What data Tessera UI collects, why, and who else sees it.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" description="What we collect, why, and who else sees it. We collect little and we do not sell it.">
      <LegalSection heading="Summary">
        <p>
          We use anonymous page view analytics. If you buy Pro, we keep your email and GitHub username so we can give you access. We run no
          ads and we never sell data.
        </p>
      </LegalSection>

      <LegalSection heading="Who is responsible">
        <p>
          Tessera UI (https://www.tessera-ui.com) is run by Tommy Purcell, an individual. Contact: <SupportEmailLink />.
        </p>
      </LegalSection>

      <LegalSection heading="Analytics">
        <p>
          We use Vercel Web Analytics. It is cookieless and anonymous. It counts page views and a few custom events, such as which
          component was opened or copied. It does not identify you personally.
        </p>
      </LegalSection>

      <LegalSection heading="When you buy Pro">
        <p>Stripe processes your payment. Stripe collects your email, name, billing country, payment details, and the GitHub username you enter. We never see your card number.</p>
        <p>We store your GitHub username and email so we can:</p>
        <LegalList
          items={[
            'invite you to the private Pro repository and remove access when a plan ends or is refunded',
            'answer your support emails',
          ]}
        />
        <p>GitHub receives your username when we send the repository invite.</p>
      </LegalSection>

      <LegalSection heading="What is stored in your browser">
        <p>The site uses your browser&apos;s localStorage for three things:</p>
        <LegalList
          items={[
            'your light or dark theme choice',
            'a marker that you have Pro, set on the thank-you page after checkout',
            'the component that led you to a purchase, used for analytics',
          ]}
        />
        <p>You can clear these at any time in your browser settings.</p>
      </LegalSection>

      <LegalSection heading="Who else handles data">
        <LegalList
          items={[
            'Vercel hosts the site and runs the analytics.',
            'Stripe handles payments.',
            'GitHub hosts the private Pro repository.',
          ]}
        />
        <p>Each has its own privacy policy. We do not sell your data or share it for advertising.</p>
      </LegalSection>

      <LegalSection heading="Keeping and deleting data">
        <p>
          We keep purchase details for as long as we need them to run your access. To ask us to delete
          your data, email <SupportEmailLink />. We will delete what we are allowed to. Stripe may keep payment records it is required to
          keep.
        </p>
      </LegalSection>

      <LegalSection heading="Changes">
        <p>
          We may update this policy. The date at the top shows the last change. See also the <LegalLink href="/terms">Terms of Service</LegalLink>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
