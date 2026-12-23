import { Geist_Mono } from 'next/font/google'

import { rulesFor, search } from '../src/lib/agent-demo'
import { heroField, heroStrip, tileRatio } from '../src/lib/featured'
import { getHomeData } from '../src/lib/home'
import { SEO_DESCRIPTION_SITE, SEO_TITLE_SITE } from '../src/constants/seo'
import HomeSections from './ui/HomeSections'
import AgentDemo from './ui/home/AgentDemo'
import HomeHero, { ScrollToast } from './ui/home/HomeHero'
import './ui/home/home.css'

// Geist itself is loaded site-wide (app/layout.jsx); the homepage adds its
// mono for the install command and tile labels.
const mono = Geist_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-geist-mono',
  display: 'swap',
})

export const metadata = {
  title: { absolute: `${SEO_TITLE_SITE} | Tessera UI` },
  description: SEO_DESCRIPTION_SITE,
  openGraph: { title: `${SEO_TITLE_SITE} | Tessera UI`, description: SEO_DESCRIPTION_SITE },
}

const shortText = (description) => description.split(/[.;]| and a | with a /)[0]

export default function HomePage() {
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

  return (
    <main id="main-content" className={`home ${mono.variable}`}>
      <HomeHero total={total} tiles={resolve(heroField)} stripTiles={resolve(heroStrip)} />
      <AgentDemo
        tile={card('application/billing-toggle', 300)}
        results={results}
        rules={rulesFor('application/billing-toggle')}
        heading={
          <>
            It reads the rules <em>before</em> it writes code.
          </>
        }
        intro="Watch an agent add a billing switch: it searches, checks the use and avoid rules, then installs the source."
      />
      <HomeSections tabs={tabs} />
      <ScrollToast total={total} />
    </main>
  )
}
