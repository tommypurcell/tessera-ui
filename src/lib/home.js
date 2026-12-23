import { collectionTitles, getCollection, getCollectionNames } from './content'
import {
  featuredComponents,
  heroMosaic,
  hiddenFromHomepage,
  orderForBrowsing,
  toCardData,
} from './featured'

// Homepage data shared by the live homepage and the hero prototypes.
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
  // The hero already shows the mosaic picks, so the Featured tab leads with the rest.
  const inMosaic = new Set(heroMosaic.flat().map(({ path }) => path))
  const featured = [...featuredComponents]
    .sort((a, b) => Number(inMosaic.has(a)) - Number(inMosaic.has(b)))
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
  return { total, byPath, tabs, card }
}
