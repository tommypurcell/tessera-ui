import { LibraryCard } from './ComponentCard'
import IosPhone from './IosPhone'

// A SwiftUI piece in a component grid: the same card as ComponentCard, with
// the recording playing inside the iPhone frame on the preview well.
export default function SwiftCard({ piece }) {
  return (
    <LibraryCard
      href={`/ios/${piece.slug}`}
      title={piece.title}
      tag="swift"
      label={piece.label}
      wellClassName="flex aspect-[16/10] items-center justify-center py-5"
      cardProps={{ 'data-ios-hover': true }}
    >
      <IosPhone piece={piece} className="h-full" />
    </LibraryCard>
  )
}
