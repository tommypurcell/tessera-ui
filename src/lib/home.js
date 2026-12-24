import { collectionTitles, getCollection, getCollectionNames } from './content'
import {
  featuredComponents,
  heroField,
  hiddenFromHomepage,
  orderForBrowsing,
  toCardData,
} from './featured'
import { getIosPieces, iosTypeLabels } from './ios-registry'

// Data for the homepage.
export function getHomeData() {
  const collections = getCollectionNames().map((category) => ({
    category,
    title: collectionTitles[category] ?? category,
    items: getCollection(category),
  }))
  const total = collections.reduce((sum, { items }) => sum + items.length, 0)
  const byPath = new Map(
    collections.flatMap(({ items }) =>
      items.map((item) => [`${item.category}/${item.slug}`, item]),
    ),
  )
  // The hero already shows its picks, so the Featured tab leads with the rest.
  const inHero = new Set(heroField.map(({ path }) => path))
  const featured = [...featuredComponents]
    .sort((a, b) => Number(inHero.has(a)) - Number(inHero.has(b)))
    .map((path) => byPath.get(path))
    .filter(Boolean)
  const tabs = [
    {
      id: 'featured',
      label: 'Featured',
      count: featured.length,
      href: '/components',
      linkLabel: 'All components',
      live: true,
      components: featured.map(toCardData),
    },
    ...collections.map(({ category, title, items }) => ({
      id: category,
      label: title,
      count: items.length,
      href: `/components/${category}`,
      linkLabel: `All ${title}`,
      components: orderForBrowsing(items)
        .filter((item) => item.thumbnails && !hiddenFromHomepage.test(item.slug))
        .slice(0, 9)
        .map(toCardData),
    })),
  ]
  const iosPieces = getIosPieces()
  if (iosPieces.length > 0) {
    tabs.push({
      id: 'ios',
      label: 'iOS',
      count: iosPieces.length,
      href: '/ios',
      linkLabel: 'All iOS',
      ios: iosPieces,
    })
  }
  // Card data for any component path, or null when it doesn't exist.
  const card = (path, width) => {
    const item = byPath.get(path)
    if (!item) {
      return null
    }
    const data = toCardData(item)
    return data.example
      ? { ...data, example: { ...data.example, width: width ?? data.example.width } }
      : null
  }
  return { total, byPath, tabs, card, iosTypeLabels }
}
