import { Instrument_Serif } from 'next/font/google'

import { registryFacts, rulesFor, search } from '../../src/lib/hero-crafted'
import { fieldA2StripTiles, fieldA2Tiles, tileRatio } from '../../src/lib/hero-prototypes'
import { getHomeData } from '../../src/lib/home'
import HomeSections from '../ui/HomeSections'
import AgentDemo from '../ui/crafted/AgentDemo'
import FieldHeroA2 from '../ui/crafted/FieldHeroA2'
import '../ui/crafted/crafted.css'
import '../ui/crafted/field-a2.css'

// Same display serif as D, for the headline and the CTA.
const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  display: 'swap',
})

export const metadata = { title: 'Hero A2: Component field', robots: { index: false } }

const shortText = (description) => description.split(/[.;]| and a | with a /)[0]

export default function HeroA2() {
  const { tabs, card } = getHomeData()
  const facts = registryFacts()
  const resolve = (list) =>
    list
      .map(({ path, lw, h, ...rest }) => {
        const tile = card(path, lw)
        return tile && { ...tile, ...rest, ratio: tileRatio(lw, h) }
      })
      .filter(Boolean)
  const results = search('pricing toggle', 3).map((entry) => ({
    id: entry.name,
    text: shortText(entry.description),
  }))
  const rules = rulesFor('application/billing-toggle')
  return (
    <main
      id="main-content"
      className="crafted crafted--d crafted--a2"
      style={{ '--font-serif': serif.style.fontFamily }}
    >
      <style>{`:root{--font-serif:${serif.style.fontFamily}}`}</style>
      <FieldHeroA2
        facts={facts}
        tiles={resolve(fieldA2Tiles)}
        stripTiles={resolve(fieldA2StripTiles)}
      />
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
