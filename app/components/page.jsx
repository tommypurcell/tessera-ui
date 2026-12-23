import Link from 'next/link'

import ComponentGrid from '../ui/ComponentGrid'
import ComponentsSidebar from '../ui/ComponentsSidebar'
import { orderForBrowsing } from '../../src/lib/featured'
import { collectionTitles, getCollection, getCollectionNames, getSidebarGroups } from '../../src/lib/content'

const commonNeeds = [
  {
    title: 'Build a dashboard',
    description: 'Start with workspace structure, then add charts, data views, and tables.',
    links: [
      ['/components/application/rebuilt-dashboard', 'Operations dashboards'],
      ['/components/application/charts', 'Charts'],
      ['/components/application/stats', 'Stats'],
      ['/components/application/tables', 'Tables'],
      ['/components/application/rebuilt-data', 'Data views'],
    ],
  },
  {
    title: 'Build a form or workflow',
    description: 'Inputs, selectors, validation surfaces, and step-based flows.',
    links: [
      ['/components/application/inputs', 'Inputs'],
      ['/components/application/selects', 'Selects'],
      ['/components/application/checkboxes', 'Checkboxes'],
      ['/components/application/radio-groups', 'Radio groups'],
      ['/components/application/steps', 'Steps'],
    ],
  },
  {
    title: 'Build a landing page',
    description: 'Move from headers and feature sections to pricing and closing CTAs.',
    links: [
      ['/components/marketing/rebuilt-sections', 'Example-site sections'],
      ['/components/marketing/headers', 'Headers'],
      ['/components/marketing/feature-grids', 'Feature grids'],
      ['/components/marketing/pricing', 'Pricing'],
      ['/components/marketing/ctas', 'CTAs'],
    ],
  },
  {
    title: 'Polish the system',
    description: 'Refine hierarchy, spacing, surfaces, typography, and visual signals.',
    links: [
      ['/components/building-blocks/hierarchy-patterns', 'Hierarchy patterns'],
      ['/components/building-blocks/layout-primitives', 'Layout primitives'],
      ['/components/building-blocks/surfaces', 'Surfaces'],
      ['/components/building-blocks/typography-primitives', 'Typography primitives'],
      ['/components/building-blocks/color-signals', 'Color signals'],
    ],
  },
]

export const metadata = {
  title: 'All components',
  description:
    'Browse every Tessera UI component by collection, or search by what you are building.',
}

function toCardData({ slug, category, title, description, terms, components, thumbnails }) {
  return { slug, category, title, description, terms, thumbnails, components: components.map(({ title: variantTitle }) => ({ title: variantTitle })) }
}

export default function ComponentsPage() {
  const collections = getCollectionNames().map((category) => ({
    category,
    title: collectionTitles[category] ?? category,
    components: getCollection(category),
  }))
  const components = orderForBrowsing(collections.flatMap(({ components: items }) => items)).map(toCardData)
  const tabs = collections.map(({ category, title, components: items }) => ({ id: category, label: title, count: items.length }))

  return (
    <div className="flex w-full items-start">
      <ComponentsSidebar groups={getSidebarGroups()} />
      <main id="main-content" className="min-w-0 flex-1 px-4 py-10 xl:px-8">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-3xl font-medium tracking-tight text-gray-950 md:text-4xl">All components</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-gray-600">
            Pick a collection, search by what you are building, or start from a common need below.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {commonNeeds.map(({ title, links }) => (
              <div key={title}>
                <h2 className="font-medium text-gray-950">{title}</h2>
                <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                  {links.map(([href, label]) => (
                    <li key={href}>
                      <Link href={href} className="text-gray-500 hover:text-gray-950">{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-10">
            <ComponentGrid components={components} tabs={tabs} />
          </div>
        </div>
      </main>
    </div>
  )
}
