import { LibraryCard } from './ComponentCard'
import IosPhone from './IosPhone'

// A SwiftUI piece in a component grid: the same card as ComponentCard, with
// the recording playing inside the iPhone frame on the preview well. The
// phone fills 78% of the well's height, centred. Its "SwiftUI" tag is its
// category, so it shows no second label.
export default function SwiftCard({ piece, quickLook = false }) {
  const href = `/ios/${piece.slug}`
  return (
    <LibraryCard
      href={href}
      title={piece.title}
      tag="swift"
      wellClassName="lib-card-well-phone aspect-[16/10]"
      cardProps={{ 'data-ios-hover': true }}
      quickLook={quickLook ? { kind: 'ios', slug: piece.slug, href } : undefined}
    >
      <IosPhone piece={piece} className="h-[78%]" />
    </LibraryCard>
  )
}
