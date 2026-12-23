import Link from 'next/link'

export default function NotFound() {
  return (
    <main id="main-content" className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-medium text-gray-500">404</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight">This page doesn’t exist</h1>
      <p className="mt-4 text-gray-600">It may have moved. Try the component library or go back home.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/components" className="rounded-xl bg-gray-950 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 dark:!bg-gray-100 dark:!text-gray-950">
          Browse components
        </Link>
        <Link href="/" className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-950 hover:bg-gray-100">
          Back to home
        </Link>
      </div>
    </main>
  )
}
