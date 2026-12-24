import Link from 'next/link'

import IosGrid from '../ui/IosGrid'
import { getIosPieces, iosTypeLabels } from '../../src/lib/ios-registry'
import { toIosCardData } from '../../src/lib/featured'

export const metadata = {
  title: 'SwiftUI components for iOS',
  description:
    'SwiftUI animations and components recorded in the iOS Simulator, with when-to-use metadata your coding agent can read.',
  alternates: { canonical: '/ios' },
}

export default function IosPage() {
  const pieces = getIosPieces()

  return (
    <main id="main-content" className="mx-auto w-full max-w-7xl px-4 py-10 xl:px-8">
      <h1 className="text-3xl font-medium tracking-tight text-gray-950 md:text-4xl">SwiftUI</h1>
      <p className="mt-3 max-w-2xl text-base leading-7 text-gray-600">
        SwiftUI you can paste into Xcode. Every recording is the real code running in the iOS Simulator, and every piece
        says when to use it, when not to, and which iOS it needs, so your coding agent can choose.
      </p>
      <p className="mt-3 text-sm text-gray-500">
        {pieces.filter((piece) => piece.tier !== 'pro').length} free · {pieces.filter((piece) => piece.tier === 'pro').length} Pro · No Swift packages · Agents read{' '}
        <Link href="/llms-ios.txt" className="font-medium text-gray-700 underline decoration-gray-300 underline-offset-4 hover:text-gray-950">
          llms-ios.txt
        </Link>
      </p>
      <div className="mt-8">
        <IosGrid pieces={pieces.map(toIosCardData)} typeLabels={iosTypeLabels} />
      </div>
    </main>
  )
}
