import { getHomeData } from '../../src/lib/home'
import { cellGroups, registryCells, registryFacts, rulesFor, search, searchScene } from '../../src/lib/hero-crafted'
import HomeSections from '../ui/HomeSections'
import AgentDemo from '../ui/crafted/AgentDemo'
import ConsoleHero from '../ui/crafted/ConsoleHero'
import '../ui/crafted/crafted.css'

export const metadata = { title: 'Hero E: Registry console', robots: { index: false } }

// Three real searches; each pick is the top result and has a dark variant.
const sceneList = [
  { query: 'billing toggle', path: 'application/billing-toggle', width: 254 },
  { query: 'date range', path: 'application/date-range-picker', width: 600 },
  { query: 'range slider', path: 'application/slider-range-histogram', width: 300 },
]

const shortText = (description) => description.split(/[.;]| and a | with a /)[0]

export default function HeroE() {
  const { tabs, card } = getHomeData()
  const facts = registryFacts()
  const scenes = sceneList.map(({ query, path }) => searchScene(query, path))
  const tiles = sceneList.map(({ path, width }) => card(path, width))
  const results = search('pricing toggle', 3).map((entry) => ({ id: entry.name, text: shortText(entry.description) }))
  return (
    <main id="main-content" className="crafted crafted--e">
      <ConsoleHero facts={facts} cells={registryCells()} groups={cellGroups} scenes={scenes} tiles={tiles} />
      <AgentDemo
        variant="e"
        tile={card('application/billing-toggle', 300)}
        results={results}
        rules={rulesFor('application/billing-toggle')}
        heading="It reads the rules before it writes code."
        intro="The same registry, run by an agent: search by intent, check the use and avoid rules, install the source."
      />
      <HomeSections tabs={tabs} skipAgentFeatures />
    </main>
  )
}
