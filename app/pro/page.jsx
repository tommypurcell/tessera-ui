import Link from 'next/link'

// /pro is an alias for /pricing. The site is a static export, so redirect()
// would only fire after JavaScript loads; a meta refresh works on any host.
export const metadata = { title: 'Pricing', alternates: { canonical: '/pricing' }, robots: { index: false } }

export default function ProPage() {
  return (
    <main id="main-content" className="mx-auto max-w-7xl px-4 py-24 text-center text-gray-600">
      <meta httpEquiv="refresh" content="0; url=/pricing/" />
      <p>
        Pro plans live on <Link href="/pricing" className="text-gray-950 underline">the pricing page</Link>.
      </p>
    </main>
  )
}
