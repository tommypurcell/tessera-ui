import fs from 'node:fs'
import path from 'node:path'

import { Geist_Mono } from 'next/font/google'

import { heroField, heroStrip, previewWidths, toCardData } from '../src/lib/featured'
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

// Pixel size of each stored screenshot, by URL: the quick look reads the
// component's own width from it and shows the shot at the live scale while
// the example loads.
function screenshotSizes() {
  const file = path.join(process.cwd(), 'public', 'screenshots', 'manifest.json')
  if (!fs.existsSync(file)) {
    return new Map()
  }
  const { screenshots } = JSON.parse(fs.readFileSync(file, 'utf8'))
  return new Map(screenshots.map(({ url, width, height }) => [url, { width, height }]))
}

// What the quick look needs for every piece the homepage shows (hero tiles,
// every tab's cards, every SwiftUI piece), keyed by slug, so a card anywhere
// on the page can open it with the `tessera:quicklook` event.
function quickLookData({ byPath, tabs, iosTypeLabels }, heroPaths) {
  const web = {}
  const ios = {}
  const shots = screenshotSizes()
  const addWeb = (item) => {
    const key = `${item.category}/${item.slug}`
    if (web[key]) {
      return
    }
    const card = toCardData(item)
    if (!card.example) {
      return
    }
    web[key] = {
      kind: 'web',
      slug: card.slug,
      category: card.category,
      title: card.title,
      description: card.description,
      pro: card.pro,
      thumbnails: card.thumbnails,
      example: { light: card.example.light, dark: card.example.dark },
      // The component's own layout width (the grid card's preview width);
      // unknown widths are measured in the modal.
      naturalWidth: previewWidths[key] ?? null,
      shot: shots.get(card.thumbnails?.light ?? card.thumbnails?.dark) ?? null,
    }
    // Plain slug for the event's short form; the first piece listed wins.
    web[card.slug] ??= web[key]
  }
  const addIos = (piece) => {
    if (ios[piece.slug]) {
      return
    }
    ios[piece.slug] = {
      kind: 'ios',
      slug: piece.slug,
      title: piece.title,
      description: piece.description,
      typeLabel: iosTypeLabels[piece.type],
      minIOS: piece.requirements.minIOS,
      preview: { video: piece.preview.video, poster: piece.preview.poster, frame: piece.preview.frame },
    }
  }
  for (const path of heroPaths) {
    const item = byPath.get(path)
    if (item) {
      ;(path.startsWith('ios/') ? addIos : addWeb)(item)
    }
  }
  for (const tab of tabs) {
    for (const component of tab.components ?? []) {
      const item = byPath.get(component.kind === 'ios' ? `ios/${component.slug}` : `${component.category}/${component.slug}`)
      if (item) {
        ;(component.kind === 'ios' ? addIos : addWeb)(item)
      }
    }
  }
  for (const [path, item] of byPath) {
    if (path.startsWith('ios/')) {
      addIos(item)
    }
  }
  return { web, ios }
}

export default function HomePage() {
  const home = getHomeData()
  const { total, tabs, heroTile, iosTypeLabels } = home
  const resolve = (list) => list.map(heroTile).filter(Boolean)
  const heroPaths = [...heroField, ...heroStrip].map(({ path, ios }) => (ios ? `ios/${ios}` : path))

  return (
    <main id="main-content" className={`home ${mono.variable}`}>
      <HomeHero
        total={total}
        tiles={resolve(heroField)}
        stripTiles={resolve(heroStrip)}
        quickItems={quickLookData(home, heroPaths)}
      />
      <HomeSections tabs={tabs} iosTypeLabels={iosTypeLabels} />
      <ScrollToast total={total} />
    </main>
  )
}
