import Link from 'next/link'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { notFound } from 'next/navigation'

import { checkoutReady, proSourceLocked } from '../../../../src/lib/pricing'
import { absoluteUrl } from '../../../../src/lib/site'
import {
  collectionTitles,
  getCollection,
  getCollectionNames,
  getComponent,
  getExampleMarkup,
  getExampleSrc,
  getRegistryEntry,
  getRegistryTsxSource,
  getSidebarGroups,
} from '../../../../src/lib/content'
import ComponentCard from '../../../ui/ComponentCard'
import ComponentPreview from '../../../ui/ComponentPreview'
import ComponentsSidebar from '../../../ui/ComponentsSidebar'
import ProCodeLock from '../../../ui/ProCodeLock'
import CopyCommand from '../../../ui/CopyCommand'
import CopyPageButton from '../../../ui/CopyPageButton'
import OnThisPage from '../../../ui/OnThisPage'
import { cardLabel } from '../../../../src/lib/featured'

// Registry text marks code with backticks; show those runs as <code>.
function InlineCode({ text }) {
  return text.split(/(`[^`]+`)/).map((part, index) =>
    part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
      <code key={index} className="rounded-md border border-gray-200 bg-gray-100 px-1.5 py-0.5 font-mono text-[0.85em] text-gray-950">
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  )
}

// Previous / next within the component's own category, with the counter.
function PrevNext({ category, previous, next, position, total, groupName, className = '' }) {
  return (
    <div className={`flex shrink-0 items-center gap-2 ${className}`}>
      <span className="mr-1 text-sm text-gray-500 tabular-nums">
        {position} of {total} in {groupName}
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
          <span key={label} aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-300 dark:text-gray-700">
            <Icon className="size-4" />
          </span>
        ),
      )}
    </div>
  )
}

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
    title: `${component.pro ? 'Pro' : 'Free'} Tailwind CSS ${component.title}`,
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
    name: `${component.pro ? 'Pro' : 'Free'} Tailwind CSS ${component.title}`,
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
  const categoryTitle = collectionTitles[category] ?? category
  // Step through the component's own category ("Agents", "Billing"…) when it
  // has one finer than the collection; otherwise the whole collection.
  const collection = getCollection(category)
  const label = cardLabel(component)
  const sameLabel = collection.filter((item) => cardLabel(item) === label)
  const hasGroup = category === 'application' && label !== categoryTitle && sameLabel.length > 1
  const siblings = hasGroup ? sameLabel : collection
  const groupName = hasGroup ? label : categoryTitle
  const position = siblings.findIndex((item) => item.slug === slug)
  const previous = siblings[position - 1]
  const next = siblings[position + 1]
  const isPro = registryEntry?.tier === 'pro' || component.pro === true
  // Once Pro is on sale its source stays off this page (see proSourceLocked).
  const isProLocked = isPro && proSourceLocked
  const componentId = `${category}/${slug}`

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
    ...previews.map((preview) => ({
      id: preview.id,
      label: preview.title,
      className: preview.dark ? 'hidden dark:block' : preview.hasDarkVariant ? 'dark:hidden' : undefined,
    })),
    { id: 'installation', label: 'Installation' },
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
        <main id="main-content" className="flex min-w-0 flex-1 justify-center gap-12 px-4 py-6 xl:px-10">
          <div className="w-full max-w-6xl min-w-0">
            <div className="flex items-center justify-between gap-4">
              <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-sm text-gray-500 sm:flex">
                <Link href="/components" className="hover:text-gray-950">Components</Link>
                <ChevronRight className="size-3.5 shrink-0" />
                <Link href={`/components/${category}`} className="truncate hover:text-gray-950">{categoryTitle}</Link>
                <ChevronRight className="size-3.5 shrink-0" />
                <span className="truncate text-gray-950">{component.title}</span>
              </nav>
              <nav aria-label="Breadcrumb" className="sm:hidden">
                <Link href={`/components/${category}`} className="-ml-1 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-950">
                  <ChevronLeft className="size-4" />
                  {categoryTitle}
                </Link>
              </nav>
              <PrevNext
                category={category}
                previous={previous}
                next={next}
                position={position + 1}
                total={siblings.length}
                groupName={groupName}
                className="max-sm:hidden"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <h1 className="flex flex-wrap items-center gap-3 text-3xl font-medium tracking-tight text-gray-950">
                {component.title}
                {isPro && (
                  <span className="rounded-full border border-gray-300 px-2 py-0.5 text-xs font-medium tracking-normal text-gray-700">Pro</span>
                )}
              </h1>
              <CopyPageButton className="max-sm:hidden" markdownHref={`/components/${category}/${slug}/markdown.md`} />
            </div>

            <div className="mt-5 space-y-14">
              {previews.map((preview) => (
                <ComponentPreview
                  key={preview.id}
                  component={preview}
                  isOnlyVariant={component.components.length === 1}
                  category={category}
                  slug={slug}
                  markup={isProLocked ? null : getExampleMarkup(category, slug, preview.index, preview.dark)}
                  tsxMarkup={isProLocked ? null : getRegistryTsxSource(category, slug, preview.index, preview.dark)}
                  proLock={
                    isProLocked
                      ? {
                          component: componentId,
                          repositoryPath: `registry/components/${category}/${slug}`,
                          exampleSrc: getExampleSrc(category, slug, preview.index, preview.dark),
                        }
                      : null
                  }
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

            <section id="about" className="mt-10 scroll-mt-24">
              <p className="max-w-2xl text-lg leading-8 text-gray-600">{component.description}</p>
              {isPro && (
                <p className="mt-2 text-sm text-gray-500">
                  {checkoutReady ? 'Pro component.' : 'Pro component, included free while Pro is in preview.'}
                </p>
              )}
            </section>

            <section id="installation" className="mt-10 scroll-mt-24">
              <h2 className="mb-4 text-2xl font-medium tracking-tight text-gray-950">Installation</h2>
              {isProLocked ? (
                <ProCodeLock
                  component={componentId}
                  title={component.title}
                  repositoryPath={`registry/components/${category}/${slug}`}
                  trigger="install"
                />
              ) : (
                <CopyCommand command={`npx tessera-ui@latest add ${category}-${slug}`} className="w-full sm:w-auto" />
              )}
            </section>

            <PrevNext
              category={category}
              previous={previous}
              next={next}
              position={position + 1}
              total={siblings.length}
              groupName={groupName}
              className="mt-8 sm:hidden"
            />
            {notes.map(({ id, label, items }) => (
              <section key={id} id={id} className="mt-14 scroll-mt-24">
                <h2 className="text-2xl font-medium tracking-tight text-gray-950">{label}</h2>
                <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-7 text-gray-600">
                  {items.map((text) => (
                    <li key={text}>
                      <InlineCode text={text} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            <section id="related" className="mt-16 scroll-mt-24 border-t border-gray-200 pt-10">
              {related.length > 0 && (
                <>
                  <h2 className="text-2xl font-medium tracking-tight">Related components</h2>
                  <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {related.map((item) => (
                      <ComponentCard key={item.slug} component={item} />
                    ))}
                  </ul>
                </>
              )}
              <Link
                href={`/components/${category}`}
                className="group mt-8 inline-flex h-10 items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 text-sm font-medium text-gray-950 transition-colors hover:border-gray-400 hover:bg-gray-50"
              >
                View all {categoryTitle} components
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </Link>
            </section>
          </div>
          <OnThisPage items={tocItems} markdownHref={`/components/${category}/${slug}/markdown.md`} />
        </main>
      </div>
    </>
  )
}
