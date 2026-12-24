import { Geist_Mono } from 'next/font/google'

import { heroField, heroStrip, tileRatio } from '../src/lib/featured'
import { getHomeData } from '../src/lib/home'
import { SEO_DESCRIPTION_SITE, SEO_TITLE_SITE } from '../src/constants/seo'
import HomeSections from './ui/HomeSections'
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

export default function HomePage() {
  const { total, tabs, card, iosTypeLabels } = getHomeData()
  const resolve = (list) =>
    list
      .map(({ path, lw, h, ...rest }) => {
        const tile = card(path, lw)
        return tile && { ...tile, ...rest, ratio: tileRatio(lw, h) }
      })
      .filter(Boolean)

  return (
    <main id="main-content" className={`home ${mono.variable}`}>
      <HomeHero total={total} tiles={resolve(heroField)} stripTiles={resolve(heroStrip)} />
      <HomeSections tabs={tabs} iosTypeLabels={iosTypeLabels} />
      <ScrollToast total={total} />
    </main>
  )
}
