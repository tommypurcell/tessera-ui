import { cardTiles } from '../../src/lib/hero-prototypes'
import { getHomeData } from '../../src/lib/home'
import CardHero from '../ui/heroes/CardHero'
import HomeSections from '../ui/HomeSections'
import '../ui/heroes/heroes.css'

export const metadata = { title: 'Hero prototype C: Big card', robots: { index: false } }

export default function HeroC() {
  const { total, tabs, card } = getHomeData()
  const tiles = Object.fromEntries(
    Object.entries(cardTiles).map(([key, { path, lw }]) => [key, card(path, lw)]),
  )
  return (
    <main id="main-content">
      <CardHero total={total} tiles={tiles} />
      <HomeSections tabs={tabs} />
    </main>
  )
}
