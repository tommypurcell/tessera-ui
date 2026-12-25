import { ArrowUpRight } from 'lucide-react'

import CardLink from './CardLink'
import LivePreview from './LivePreview'
import './library-card.css'

const tagLabels = { pro: 'Pro', new: 'New', swift: 'SwiftUI' }

// The one tag a card shows after its title.
export function CardTag({ tag }) {
  if (!tagLabels[tag]) {
    return null
  }
  return <span className={`lib-tag lib-tag-${tag}`}>{tagLabels[tag]}</span>
}

// The shared card: preview well on top, a 52px footer strip with the title
// (its link covers the whole card), one tag, and a category label with ↗.
// `compact` (narrow two-up phone grids) hides the label on small screens.
// `quickLook` (homepage only): the detail of the `tessera:quicklook` event a
// plain click sends, so the card opens in the quick look (see CardLink).
export function LibraryCard({
  href,
  title,
  tag,
  label,
  compact = false,
  wellClassName = 'aspect-[4/3]',
  cardProps,
  quickLook,
  children,
}) {
  return (
    <li>
      <article className="lib-card group" {...cardProps}>
        <div className={`lib-card-well ${wellClassName}`}>{children}</div>
        <div className="lib-card-footer">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="lib-card-title">
              <CardLink href={href} quickLook={quickLook} className="lib-card-link">
                {title}
              </CardLink>
            </h3>
            <CardTag tag={tag} />
          </div>
          <span className="lib-card-meta">
            {label && <span className={compact ? 'max-sm:hidden' : undefined}>{label}</span>}
            <ArrowUpRight className="lib-card-arrow" strokeWidth={1.75} aria-hidden="true" />
          </span>
        </div>
      </article>
    </li>
  )
}

// A component in a grid. `live` renders its real example (playing its demo
// loop while on screen); otherwise its screenshot. Either way the whole card
// links to the component page.
export default function ComponentCard({ component, live = false, quickLook = false, tint = null }) {
  const href = `/components/${component.category}/${component.slug}`
  const { light, dark } = component.thumbnails ?? {}
  const tag = component.tag ?? (component.pro ? 'pro' : null)
  // Screenshots carry their own page background, so they fill the well.
  const imageClass = 'absolute inset-0 size-full object-cover'

  return (
    <LibraryCard
      href={href}
      title={component.title}
      tag={tag}
      label={component.label}
      quickLook={quickLook ? { kind: 'web', slug: component.slug, category: component.category, href } : undefined}
    >
      {live && component.example ? (
        <LivePreview example={component.example} thumbnails={component.thumbnails} title={component.title} tint={tint} />
      ) : (
        <>
          {light && <img src={light} alt="" loading="lazy" className={`${imageClass} ${dark ? 'dark:hidden' : ''}`} />}
          {dark && <img src={dark} alt="" loading="lazy" className={`${imageClass} ${light ? 'hidden dark:block' : ''}`} />}
        </>
      )}
    </LibraryCard>
  )
}
