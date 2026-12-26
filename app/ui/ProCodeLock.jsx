'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

import { PRO_REPOSITORY_URL } from '../../src/lib/pricing'
import { hasProAccess } from '../../src/lib/pro-access'
import { rememberCheckoutSource, trackProGate } from '../../src/lib/track'

// Stands in for a Pro piece's code once Pro is on sale (see proSourceLocked in
// src/lib/pricing.js): the source is not on the page. Visitors get a way to
// the plans; a browser marked as Pro (src/lib/pro-access.js) gets the path to
// the same files in the private repo.
//
// `component` is the analytics id ("application/agent-swarm", "ios/koi"),
// `repositoryPath` the folder in the private repo, `trigger` the event's
// trigger ("code" for a code panel, "install" for the install box).
export default function ProCodeLock({ component, title, repositoryPath, trigger = 'code', className = '' }) {
  const [hasPro, setHasPro] = useState(false)

  // Read after mount: storage is not available while rendering on the server.
  useEffect(() => {
    setHasPro(hasProAccess())
  }, [])

  if (hasPro) {
    return (
      <div className={`rounded-xl border border-gray-200 bg-white p-5 text-sm leading-6 text-gray-600 ${className}`}>
        <p className="font-medium text-gray-950">You have Pro.</p>
        <p className="mt-1">
          The source for {title} is in the private repo you were invited to, at{' '}
          <a
            href={`${PRO_REPOSITORY_URL}/tree/main/${repositoryPath}`}
            className="font-mono text-[13px] text-gray-950 underline decoration-gray-300 underline-offset-4 hover:decoration-gray-950"
          >
            {repositoryPath}
          </a>
          .
        </p>
      </div>
    )
  }

  return (
    <div className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 ${className}`}>
      <div className="min-w-0 text-sm leading-6">
        <p className="font-medium text-gray-950">The code for {title} comes with Tessera Pro.</p>
        <p className="text-gray-600">One payment or a yearly plan. The source is yours to edit.</p>
      </div>
      <Link
        href="/pricing"
        onClick={() => {
          trackProGate(component, trigger)
          rememberCheckoutSource(component)
        }}
        className="inline-flex shrink-0 items-center rounded-lg bg-gray-950 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-800 dark:bg-white dark:text-gray-950 dark:hover:bg-gray-200"
      >
        See Pro plans
      </Link>
    </div>
  )
}
