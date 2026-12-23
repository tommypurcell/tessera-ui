import { heroMosaic } from '../src/lib/featured'
import { getHomeData } from '../src/lib/home'
import { SEO_DESCRIPTION_SITE, SEO_TITLE_SITE } from '../src/constants/seo'
import HomeSections from './ui/HomeSections'
import MosaicHero from './ui/MosaicHero'

export const metadata = {
  title: { absolute: `${SEO_TITLE_SITE} | Tessera UI` },
  description: SEO_DESCRIPTION_SITE,
  openGraph: { title: `${SEO_TITLE_SITE} | Tessera UI`, description: SEO_DESCRIPTION_SITE },
}

export default function HomePage() {
  const { total, tabs, card } = getHomeData()
  const mosaic = heroMosaic.map((column) =>
    column
      .map(({ path, width, height, mobile }) => {
        const tile = card(path, width)
        if (!tile) {
          return null
        }
        // Tile height / width: content scaled to 92% of the width, plus the
        // 4% inset above and below.
        const ratio = 0.92 * (height / width) + 0.08
        const mobileRatio = mobile ? 0.92 * (mobile / 330) + 0.08 : ratio
        return { ...tile, ratio, mobileRatio, mobile: Boolean(mobile) }
      })
      .filter(Boolean),
  )

  return (
    <main id="main-content">
      <MosaicHero total={total} columns={mosaic} />
      <HomeSections tabs={tabs} />
    </main>
  )
}
