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
  const toCard = (path) => {
    const item = byPath.get(path)
    if (!item) {
      return null
    }
    return path.startsWith('ios/') ? { ...toIosCardData(item), label: iosTypeLabels[item.type] } : toCardData(item)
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
      components: featured,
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
      components: orderForBrowsing(items)
        .filter((item) => item.thumbnails && !hiddenFromHomepage.test(item.slug))
        .sort((a, b) => Number(!a.components[0]?.dark) - Number(!b.components[0]?.dark))
        .slice(0, 9)
        .map(toCardData),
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
