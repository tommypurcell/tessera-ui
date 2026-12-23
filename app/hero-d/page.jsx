import { Instrument_Serif } from 'next/font/google'

import pkg from '../../package.json'
import { getHomeData } from '../../src/lib/home'
import { registryFacts, rulesFor, search } from '../../src/lib/hero-crafted'
import HomeSections from '../ui/HomeSections'
import AgentDemo from '../ui/crafted/AgentDemo'
import SpecHero from '../ui/crafted/SpecHero'
import '../ui/crafted/crafted.css'

// The one added face: a display serif with an italic, for the headline only.
const serif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], display: 'swap' })

export const metadata = { title: 'Hero D: Spec sheet', robots: { index: false } }

const shortText = (description) => description.split(/[.;]| and a | with a /)[0]

export default function HeroD() {
  const { tabs, card } = getHomeData()
  const facts = registryFacts()
  const tile = card('application/billing-toggle', 254)
  const results = search('pricing toggle', 3).map((entry) => ({ id: entry.name, text: shortText(entry.description) }))
  const rules = rulesFor('application/billing-toggle')
  return (
    <main id="main-content" className="crafted crafted--d" style={{ '--font-serif': serif.style.fontFamily }}>
      <style>{`:root{--font-serif:${serif.style.fontFamily}}`}</style>
      <SpecHero facts={facts} version={pkg.version} tile={tile} rules={rules} />
      <AgentDemo
        variant="d"
        tile={card('application/billing-toggle', 300)}
        results={results}
        rules={rules}
        heading={
          <>
            It reads the rules <em>before</em> it writes code.
          </>
        }
        intro="Watch an agent add a billing switch: it searches, checks the use and avoid rules, then installs the source."
      />
      <HomeSections tabs={tabs} skipAgentFeatures />
    </main>
  )
}
