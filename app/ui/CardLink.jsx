'use client'

import Link from 'next/link'

// A library card's title link (it covers the whole card). Cards navigate to
// the component page; only the hero tiles open the quick look.
export default function CardLink({ href, className, children }) {
  return (
    <Link href={href} className={className} prefetch={false}>
      {children}
    </Link>
  )
}
