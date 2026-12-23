import { Geist_Mono } from 'next/font/google'

import { rulesFor, search } from '../../src/lib/hero-crafted'
import { fieldA3StripTiles, fieldA3Tiles, tileRatio } from '../../src/lib/hero-prototypes'
import { getHomeData } from '../../src/lib/home'
import HomeSections from '../ui/HomeSections'
import AgentDemo from '../ui/crafted/AgentDemo'
import FieldHeroA3, { ScrollToast } from '../ui/crafted/FieldHeroA3'
import '../ui/crafted/crafted.css'
import '../ui/crafted/field-a3.css'

// Geist itself is already loaded site-wide (app/layout.jsx); add its mono
// for the command and labels.
const mono = Geist_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-geist-mono',
  display: 'swap',
})

export const metadata = { title: 'Hero A3: Component field', robots: { index: false } }

const shortText = (description) => description.split(/[.;]| and a | with a /)[0]

export default function HeroA3() {
  const { total, tabs, card } = getHomeData()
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
    <main id="main-content" className={`crafted crafted--a3 ${mono.variable}`}>
      <FieldHeroA3
        total={total}
        tiles={resolve(fieldA3Tiles)}
        stripTiles={resolve(fieldA3StripTiles)}
      />
      <AgentDemo
        variant="e"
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
      <ScrollToast total={total} />
    </main>
  )
}
