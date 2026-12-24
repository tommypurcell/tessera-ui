import { LibraryCard } from './ComponentCard'
import IosPhone from './IosPhone'

// The same card as ComponentCard with a taller well: a real recording playing
// inside the iPhone frame. Every phone is the same height.
export default function IosCard({ piece, typeLabel }) {
  return (
    <LibraryCard
      href={`/ios/${piece.slug}`}
      title={piece.title}
      label={typeLabel}
      compact
      wellClassName="flex aspect-[4/5] items-center justify-center py-5"
      cardProps={{ 'data-ios-hover': true }}
    >
      <IosPhone piece={piece} className="h-full" />
    </LibraryCard>
  )
}
