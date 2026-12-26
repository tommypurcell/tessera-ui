import LegalPage, { LegalLink, LegalList, LegalSection, SupportEmailLink } from '../ui/LegalPage'

export const metadata = {
  title: 'Terms of Service',
  description: 'The terms for using the Tessera UI website and buying Tessera Pro.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" description="The rules for using Tessera UI and buying Tessera Pro. Short and plain.">
      <LegalSection heading="Who we are">
        <p>
          Tessera UI (https://www.tessera-ui.com) is run by Tommy Purcell, an individual. In these terms, &quot;we&quot; and &quot;us&quot; mean
          Tommy Purcell. &quot;You&quot; means the person using the site or buying Pro.
        </p>
      </LegalSection>

      <LegalSection heading="Using the site">
        <p>
          You can browse the site and use the free components without an account. Please do not try to break the site, scrape it in a way
          that slows it down for others, or get around the Pro access checks.
        </p>
      </LegalSection>

      <LegalSection heading="Free components">
        <p>
          Free components are open source under the MIT license. See the <LegalLink href="/license">License</LegalLink> page for the
          details.
        </p>
      </LegalSection>

      <LegalSection heading="Tessera Pro">
        <p>Tessera Pro is a paid product. It comes in two plans:</p>
        <LegalList
          items={[
            'Yearly: you pay once a year. The plan renews every year until you cancel.',
            'Lifetime: you pay once.',
          ]}
        />
        <p>
          Current prices are on the <LegalLink href="/pricing">pricing page</LegalLink>. The price you see at checkout is the price you
          pay. Payments are handled by Stripe.
        </p>
      </LegalSection>

      <LegalSection heading="How you get Pro">
        <p>
          At checkout you enter your GitHub username. After payment we give that account read access to a private GitHub repository that
          holds the Pro source. This usually happens within a day. If it takes longer, email <SupportEmailLink />.
        </p>
        <p>
          Check that your GitHub username is correct. Access goes to the username you entered. We can fix a typo if you email us.
        </p>
      </LegalSection>

      <LegalSection heading="Yearly plan and cancelling">
        <p>
          You can cancel a yearly plan at any time. It stays active until the end of the period you paid for and then does not renew. When
          the plan ends, we remove your access to the private repository. Code you already copied into your projects stays yours to use under
          the Pro license.
        </p>
      </LegalSection>

      <LegalSection heading="Refunds">
        <p>
          You can get a full refund within 14 days of payment. Details are on the <LegalLink href="/refunds">Refund Policy</LegalLink> page.
        </p>
      </LegalSection>

      <LegalSection heading="Pro license">
        <p>
          Pro components are covered by the Pro license on the <LegalLink href="/license">License</LegalLink> page. By buying Pro you
          agree to it. If you break it, we can remove your access to the private repository.
        </p>
      </LegalSection>

      <LegalSection heading="No warranty">
        <p>
          The site and all components are provided &quot;as is&quot;, without warranty of any kind. We work hard to make them good, but we
          cannot promise they are free of bugs or fit for your exact purpose. Test them in your own project before you ship.
        </p>
      </LegalSection>

      <LegalSection heading="Limit of liability">
        <p>
          To the extent the law allows, we are not liable for damages that come from using the site or the components.
        </p>
      </LegalSection>

      {/* TODO Tommy: add a governing law and jurisdiction clause here once you know which law and courts apply. */}

      <LegalSection heading="Changes">
        <p>
          We may update these terms. The date at the top shows the last change.
        </p>
      </LegalSection>

      <LegalSection heading="Contact">
        <p>
          Questions about these terms: <SupportEmailLink />. See also the <LegalLink href="/privacy">Privacy Policy</LegalLink>.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
