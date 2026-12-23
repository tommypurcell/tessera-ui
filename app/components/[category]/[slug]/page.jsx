import Link from 'next/link'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { notFound } from 'next/navigation'

import { absoluteUrl } from '../../../../src/lib/site'
import {
  collectionTitles,
  getCollection,
  getCollectionNames,
  getComponent,
  getExampleMarkup,
  getRegistryEntry,
  getRegistryTsxSource,
  getSidebarGroups,
} from '../../../../src/lib/content'
import ComponentCard from '../../../ui/ComponentCard'
import ComponentPreview from '../../../ui/ComponentPreview'
import ComponentsSidebar from '../../../ui/ComponentsSidebar'
import CopyCommand from '../../../ui/CopyCommand'
import CopyPageButton from '../../../ui/CopyPageButton'
import OnThisPage from '../../../ui/OnThisPage'

export const dynamicParams = false

export function generateStaticParams() {
  return getCollectionNames().flatMap((category) =>
    getCollection(category).map((component) => ({
      category: String(category),
      slug: String(component.slug),
    })),
  )
}

export async function generateMetadata({ params }) {
  const { category, slug } = await params
  const component = getComponent(category, slug)
  if (!component) {
    return {}
  }
  return {
    title: `Free Tailwind CSS ${component.title}`,
    description: component.description,
    alternates: { canonical: `/components/${category}/${slug}` },
  }
}

export default async function ComponentPage({ params }) {
  const { category, slug } = await params
  if (!getCollectionNames().includes(category)) {
    notFound()
  }
  const component = getComponent(category, slug)
  if (!component) {
    notFound()
  }

  const previews = component.components.flatMap((item, position) => {
    const index = position + 1
    const base = {
      ...item,
      dark: false,
      hasDarkVariant: Boolean(item.dark),
      index,
      id: `component-${index}`,
    }
    return item.dark
      ? [
          base,
          {
            ...item,
            dark: true,
            index,
            id: `component-${index}-dark`,
          },
        ]
      : [base]
  })
  const related = getCollection(category)
    .filter(
      (item) => item.slug !== slug && item.terms.some((term) => component.terms.includes(term)),
    )
    .slice(0, 5)
  const sidebarGroups = getSidebarGroups()
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Free Tailwind CSS ${component.title}`,
    description: component.description,
    url: absoluteUrl(`/components/${category}/${slug}`),
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: previews.map((preview, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: preview.title,
        url: `${absoluteUrl(`/components/${category}/${slug}`)}#${preview.id}`,
      })),
    },
  }

  const registryEntry = getRegistryEntry(category, slug)
  const siblings = getCollection(category)
  const position = siblings.findIndex((item) => item.slug === slug)
  const previous = siblings[position - 1]
  const next = siblings[position + 1]
  const categoryTitle = collectionTitles[category] ?? category

  const notes = [
    { id: 'when-to-use', label: 'When to use', items: registryEntry?.useWhen },
    { id: 'when-not-to-use', label: 'When not to use', items: registryEntry?.avoidWhen },
    { id: 'accessibility', label: 'Accessibility', items: registryEntry?.accessibility },
    {
      id: 'responsive-behavior',
      label: 'Responsive behavior',
      items: registryEntry?.responsiveBehavior ? [registryEntry.responsiveBehavior] : [],
    },
  ].filter((note) => note.items?.length > 0)

  // Only one of a light/dark preview pair is visible, so each gets its own
  // link that shows in the same theme as the preview.
  const tocItems = [
    { id: 'installation', label: 'Installation' },
    ...previews.map((preview) => ({
      id: preview.id,
      label: preview.title,
      className: preview.dark ? 'hidden dark:block' : preview.hasDarkVariant ? 'dark:hidden' : undefined,
    })),
    ...notes.map(({ id, label }) => ({ id, label })),
    ...(related.length > 0 ? [{ id: 'related', label: 'Related' }] : []),
  ]

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <div className="flex w-full items-start">
        <ComponentsSidebar groups={sidebarGroups} />
        <main id="main-content" className="flex min-w-0 flex-1 justify-center gap-12 px-4 py-10 xl:px-10">
          <div className="w-full max-w-4xl min-w-0">
            <div className="flex items-center justify-between gap-4">
              <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm text-gray-500">
                <Link href="/components" className="hover:text-gray-950">Components</Link>
                <ChevronRight className="size-3.5 shrink-0" />
                <Link href={`/components/${category}`} className="truncate hover:text-gray-950">{categoryTitle}</Link>
                <ChevronRight className="size-3.5 shrink-0" />
                <span className="truncate text-gray-950">{component.title}</span>
              </nav>
              <div className="flex shrink-0 items-center gap-2">
                <span className="hidden text-sm text-gray-500 sm:inline">
                  {position + 1} of {siblings.length}
                </span>
                {[
                  { item: previous, label: 'Previous component', Icon: ChevronLeft },
                  { item: next, label: 'Next component', Icon: ChevronRight },
                ].map(({ item, label, Icon }) =>
                  item ? (
                    <Link
                      key={label}
                      href={`/components/${category}/${item.slug}`}
                      aria-label={`${label}: ${item.title}`}
                      className="inline-flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-950"
                    >
                      <Icon className="size-4" />
                    </Link>
                  ) : (
                    <span key={label} aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-300">
                      <Icon className="size-4" />
                    </span>
                  ),
                )}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-start justify-between gap-4">
              <h1 className="text-4xl font-semibold tracking-tight text-gray-950 md:text-5xl">{component.title}</h1>
              <CopyPageButton markdownHref={`/components/${category}/${slug}/markdown.md`} />
            </div>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-gray-600">{component.description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-gray-500">
              <span>
                {component.components.length} {component.components.length === 1 ? 'variant' : 'variants'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{previews.filter((item) => item.dark).length} with dark mode</span>
              {component.updated?.date && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Updated{' '}
                    {new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(
                      new Date(component.updated.date),
                    )}
                  </span>
                </>
              )}
            </div>

            <section id="installation" className="mt-8 scroll-mt-24">
              <CopyCommand command={`npx tessera-ui@latest add ${category}-${slug}`} />
            </section>

            <div className="mt-12 space-y-14">
              {previews.map((preview) => (
                <ComponentPreview
                  key={preview.id}
                  component={preview}
                  category={category}
                  slug={slug}
                  markup={getExampleMarkup(category, slug, preview.index, preview.dark)}
                  tsxMarkup={getRegistryTsxSource(category, slug, preview.index, preview.dark)}
                  themeVisibility={
                    preview.dark
                      ? 'hidden dark:block'
                      : preview.hasDarkVariant
                        ? 'dark:hidden'
                        : undefined
                  }
                />
              ))}
            </div>

            {notes.map(({ id, label, items }) => (
              <section key={id} id={id} className="mt-14 scroll-mt-24">
                <h2 className="text-2xl font-semibold tracking-tight text-gray-950">{label}</h2>
                <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-7 text-gray-600">
                  {items.map((text) => (
                    <li key={text}>{text}</li>
                  ))}
                </ul>
              </section>
            ))}

            <section id="related" className="mt-16 scroll-mt-24 border-t border-gray-200 pt-10">
              {related.length > 0 && (
                <>
                  <h2 className="text-2xl font-semibold tracking-tight">Related components</h2>
                  <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {related.map((item) => (
                      <ComponentCard key={item.slug} component={item} />
                    ))}
                  </ul>
                </>
              )}
              <Link
                href={`/components/${category}`}
                className="group mt-8 inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-950"
              >
                View all {categoryTitle} components{' '}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </section>
          </div>
          <OnThisPage items={tocItems} markdownHref={`/components/${category}/${slug}/markdown.md`} />
        </main>
      </div>
    </>
  )
}
