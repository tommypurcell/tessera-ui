import LegalPage, { LegalLink, LegalList, LegalSection, SupportEmailLink } from '../ui/LegalPage'

export const metadata = {
  title: 'License',
  description: 'Free components are MIT licensed. Tessera Pro has its own license: one per developer, unlimited projects.',
  alternates: { canonical: '/license' },
}

export default function LicensePage() {
  return (
    <LegalPage title="License" description="Free components are MIT. Pro has a simple license for one developer and unlimited projects.">
      <LegalSection heading="Free components: MIT">
        <p>
          The free Tessera UI library is licensed under the MIT license. You can use it, change it, and ship it in personal or commercial
          work, for free. Keep the copyright notice with the code.
        </p>
        <p>
          The full text is in the <LegalLink href="https://github.com/tommypurcell/tessera-ui/blob/main/LICENSE">LICENSE</LegalLink> file
          and the <LegalLink href="https://github.com/tommypurcell/tessera-ui/blob/main/NOTICE">NOTICE</LegalLink> file in the repository.
          NOTICE lists the projects Tessera UI builds on.
        </p>
      </LegalSection>

      <LegalSection heading="Tessera Pro license">
        <p>This license covers the Pro components you get through a paid Tessera Pro plan.</p>
      </LegalSection>

      <LegalSection heading="One license per developer">
        <p>
          One license is for one individual developer, meaning one person. If several developers on your team use Pro, each needs a license.
          For teams, <LegalLink href="/contact">contact us</LegalLink> about team pricing.
        </p>
      </LegalSection>

      <LegalSection heading="What you can do">
        <LegalList
          items={[
            'Use Pro components in unlimited personal and commercial projects.',
            'Use them in client work and in SaaS products.',
            'Change them however you like.',
            'Ship products that include Pro components compiled or embedded in them.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="What you cannot do">
        <LegalList
          items={[
            'Resell or redistribute the Pro source, alone or as part of a UI kit, template marketplace, component library, or design tool.',
            'Share the private repository access or the Pro files with people who did not buy Pro.',
            'Use Pro to build a competing component library.',
          ]}
        />
      </LegalSection>

      <LegalSection heading="Yearly and Lifetime">
        <p>
          Code you copied while your plan was active stays yours to use under this license. A Yearly plan gives you access to the private
          repository and new Pro pieces while it is active. A full refund removes access, see the <LegalLink href="/refunds">Refund Policy</LegalLink>.
        </p>
      </LegalSection>

      <LegalSection heading="No warranty">
        <p>Pro is provided &quot;as is&quot;, as described in the <LegalLink href="/terms">Terms of Service</LegalLink>.</p>
      </LegalSection>

      <LegalSection heading="Questions">
        <p>
          Not sure if your use is allowed? Email <SupportEmailLink />.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
