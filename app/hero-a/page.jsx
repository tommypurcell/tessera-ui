import { fieldStripTiles, fieldTiles, tileRatio } from '../../src/lib/hero-prototypes'
import { getHomeData } from '../../src/lib/home'
import FieldHero from '../ui/heroes/FieldHero'
import HomeSections from '../ui/HomeSections'
import '../ui/heroes/heroes.css'

export const metadata = { title: 'Hero prototype A: Component field', robots: { index: false } }

export default function HeroA() {
  const { total, tabs, card } = getHomeData()
  const resolve = (list) =>
    list
      .map(
        ({ path, lw, h, ...rest }) =>
          card(path, lw) && { ...card(path, lw), ...rest, ratio: tileRatio(lw, h) },
      )
      .filter(Boolean)
  return (
    <main id="main-content">
      <FieldHero total={total} tiles={resolve(fieldTiles)} stripTiles={resolve(fieldStripTiles)} />
      <HomeSections tabs={tabs} />
    </main>
  )
}
