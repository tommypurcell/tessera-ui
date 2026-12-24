import fs from 'node:fs'
import nodePath from 'node:path'

import { collectionTitles, getCollection, getCollectionNames } from './content'
import {
  featuredComponents,
  hiddenFromHomepage,
  orderForBrowsing,
  phoneRatio,
  tileRatio,
  toCardData,
  toIosCardData,
} from './featured'
import { getIosPieces, iosTypeLabels } from './ios-registry'

// Placeholder copy reads as unfinished on the homepage: a piece whose
// previewed example (the one its card shows) contains "Lorem" or "ipsum" is
// left out of the auto-filled collection tabs. It stays in the library.
const placeholderText = /lorem|ipsum/i
function hasPlaceholderText(card) {
  const file = card.example?.light
  if (!file) {
    return false
  }
  try {
    return placeholderText.test(fs.readFileSync(nodePath.join(process.cwd(), 'public', file), 'utf8'))
  } catch {
    return false
  }
}

// Collection tabs show up to three full rows of three.
const TAB_CARDS = 6
const fullRows = (cards) => (cards.length > 3 ? cards.slice(0, Math.min(TAB_CARDS, cards.length - (cards.length % 3))) : cards)

// Data for the homepage.
export function getHomeData() {
  const collections = getCollectionNames().map((category) => ({
    category,
    title: collectionTitles[category] ?? category,
    items: getCollection(category),
  }))
  const iosPieces = getIosPieces()
  const total = collections.reduce((sum, { items }) => sum + items.length, 0)
  const byPath = new Map(
    collections.flatMap(({ items }) =>
      items.map((item) => [`${item.category}/${item.slug}`, item]),
    ),
  )
  for (const piece of iosPieces) {
    byPath.set(`ios/${piece.slug}`, piece)
  }
  const toCard = (key) => {
    const item = byPath.get(key)
    if (!item) {
      return null
    }
    // A phone card's category is SwiftUI, which its tag already says.
    return key.startsWith('ios/') ? toIosCardData(item) : toCardData(item)
  }
  const featured = featuredComponents.map(toCard).filter(Boolean)
  const tabs = [
    {
      id: 'featured',
      label: 'Featured',
      count: featured.length,
      href: '/components',
      linkLabel: 'All components',
      live: true,
      components: featured.slice(0, TAB_CARDS),
    },
    ...collections.map(({ category, title, items }) => ({
      id: category,
      label: title,
      count: items.length,
      href: `/components/${category}`,
      linkLabel: `All ${title}`,
      // Live like Featured, so every tab's cards fill the same way.
      live: true,
      // Pieces with a dark variant first: a light-only one shows as a white
      // screenshot on a dark card.
      components: fullRows(
        orderForBrowsing(items)
          .filter((item) => item.thumbnails && !hiddenFromHomepage.test(item.slug))
          .map(toCardData)
          .filter((card) => !hasPlaceholderText(card))
          .sort((a, b) => Number(!a.example?.dark) - Number(!b.example?.dark))
          .slice(0, TAB_CARDS * 2),
      ),
    })),
  ]
  if (iosPieces.length > 0) {
    tabs.push({
      id: 'ios',
      label: 'SwiftUI',
      count: iosPieces.length,
      href: '/ios',
      linkLabel: 'All SwiftUI',
      ios: iosPieces.map(toIosCardData),
    })
  }
  // Hero tile data for a heroField / heroStrip entry, or null when its
  // component or SwiftUI piece doesn't exist.
  const heroTile = ({ path, ios, lw, h, ...rest }) => {
    if (ios) {
      const piece = byPath.get(`ios/${ios}`)
      return piece ? { ...toIosCardData(piece), ...rest, ratio: phoneRatio } : null
    }
    const item = byPath.get(path)
    const data = item && toCardData(item)
    if (!data?.example) {
      return null
    }
    return {
      ...data,
      ...rest,
      example: { ...data.example, width: lw ?? data.example.width },
      ratio: tileRatio(lw, h),
    }
  }
  return { total, byPath, tabs, heroTile, iosTypeLabels }
}
