import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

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

// The shared card: preview well on top, 56px footer with the title (its link
// covers the whole card), one tag, and a category label with an arrow.
// `compact` (narrow two-up phone grids) hides the label on small screens.
export function LibraryCard({ href, title, tag, label, compact = false, wellClassName = 'aspect-[16/10]', cardProps, children }) {
  return (
    <li>
      <article className="lib-card group" {...cardProps}>
        <div className={`lib-card-well ${wellClassName}`}>{children}</div>
        <div className="lib-card-footer">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="lib-card-title">
              <Link href={href} className="lib-card-link">
                {title}
              </Link>
            </h3>
            <CardTag tag={tag} />
          </div>
          <span className="lib-card-meta">
            {label && <span className={compact ? 'max-sm:hidden' : undefined}>{label}</span>}
            <ArrowRight className="lib-card-arrow" strokeWidth={1.75} aria-hidden="true" />
          </span>
        </div>
      </article>
    </li>
  )
}

// A component in a grid. `live` renders its real example (playing its demo
// loop while on screen); otherwise its screenshot. Either way the whole card
// links to the component page.
export default function ComponentCard({ component, live = false }) {
  const href = `/components/${component.category}/${component.slug}`
  const { light, dark } = component.thumbnails ?? {}
  const tag = component.tag ?? (component.pro ? 'pro' : null)
  // Screenshots carry their own page background, so they fill the well.
  const imageClass = 'absolute inset-0 size-full object-cover'

  return (
    <LibraryCard href={href} title={component.title} tag={tag} label={component.label}>
      {live && component.example ? (
        <LivePreview example={component.example} thumbnails={component.thumbnails} title={component.title} />
      ) : (
        <>
          {light && <img src={light} alt="" loading="lazy" className={`${imageClass} ${dark ? 'dark:hidden' : ''}`} />}
          {dark && <img src={dark} alt="" loading="lazy" className={`${imageClass} ${light ? 'hidden dark:block' : ''}`} />}
        </>
      )}
    </LibraryCard>
  )
}
