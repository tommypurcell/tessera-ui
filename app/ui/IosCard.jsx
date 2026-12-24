import { LibraryCard } from './ComponentCard'
import IosPhone from './IosPhone'

// The same card as ComponentCard with a taller well: a real recording playing
// inside the iPhone frame. Every phone is the same height: 78% of the well,
// with equal space above and below.
export default function IosCard({ piece, typeLabel, quickLook = false }) {
  const href = `/ios/${piece.slug}`
  return (
    <LibraryCard
      href={href}
      title={piece.title}
      label={typeLabel}
      tag={piece.pro || piece.tier === 'pro' ? 'pro' : undefined}
      compact
      wellClassName="lib-card-well-phone aspect-[4/5]"
      cardProps={{ 'data-ios-hover': true }}
      quickLook={quickLook ? { kind: 'ios', slug: piece.slug, href } : undefined}
    >
      <IosPhone piece={piece} className="h-[78%]" />
    </LibraryCard>
  )
}
