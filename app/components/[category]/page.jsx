import { notFound } from 'next/navigation'

import { collectionTitles, getCollection, getCollectionNames, getSidebarGroups } from '../../../src/lib/content'
import { orderForBrowsing } from '../../../src/lib/featured'
import ComponentGrid from '../../ui/ComponentGrid'
import ComponentsSidebar from '../../ui/ComponentsSidebar'

export const dynamicParams = false

const descriptions = {
  application:
    'Reusable Tailwind CSS components for dashboards, workflows, and product interfaces.',
  marketing: 'Reusable Tailwind CSS components for landing pages, marketing sites, and ecommerce.',
  neobrutalism: 'Big, bold Tailwind CSS components with high-contrast neobrutalist styling.',
  templates:
    'Complete, reusable Tailwind CSS page templates for common product and marketing layouts.',
  imports:
    'Curated open-source components with preserved source files, licenses, and registry metadata.',
  'building-blocks':
    'Small, composable Tailwind CSS building blocks for assembling consistent interfaces without starting from raw utilities.',
}

// Only what a card needs, so the client grid doesn't ship every page's MDX.
function toCardData({ slug, category, title, description, terms, components, thumbnails }) {
  return { slug, category, title, description, terms, thumbnails, components: components.map(({ title: variantTitle }) => ({ title: variantTitle })) }
}

export function generateStaticParams() {
  return getCollectionNames().map((category) => ({ category: String(category) }))
}

export async function generateMetadata({ params }) {
  const { category } = await params
  const title =
    collectionTitles[category] ?? `${category?.[0]?.toUpperCase()}${category?.slice(1)} Components`
  return { title, description: descriptions[category] }
}

export default async function CollectionPage({ params }) {
  const { category } = await params
  if (!getCollectionNames().includes(category)) {
    notFound()
  }
  const title =
    collectionTitles[category] ?? `${category[0].toUpperCase()}${category.slice(1)} Components`
  const components = getCollection(category)
  const sidebarGroups = getSidebarGroups()

  return (
    <>
      <div className="flex w-full items-start">
        <ComponentsSidebar groups={sidebarGroups} />
        <main id="main-content" className="min-w-0 flex-1 px-4 py-10 xl:px-8">
          <div className="mx-auto max-w-6xl">
            <h1 className="text-3xl font-medium tracking-tight text-gray-950 md:text-4xl">{title}</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-gray-600">{descriptions[category]}</p>
            <div className="mt-8">
              <ComponentGrid components={orderForBrowsing(components).map(toCardData)} />
            </div>
          </div>
        </main>
      </div>
    </>
  )
}
