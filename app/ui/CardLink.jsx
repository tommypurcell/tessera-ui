'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

// A library card's title link (it covers the whole card). With `quickLook`
// (the homepage), a plain click or Enter opens the quick look instead of the
// page: it dispatches `tessera:quicklook` on window with `quickLook` as the
// detail ({ kind: 'web' | 'ios', slug, ... }), and QuickLook opens the piece.
// Cmd/Ctrl-click and middle-click still open the page in a new tab, and
// Shift+click or Shift+Enter opens it here. The href stays for crawlers.
export default function CardLink({ href, quickLook, className, children }) {
  const router = useRouter()

  function onClick(event) {
    if (!quickLook || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey) {
      return
    }
    event.preventDefault()
    if (event.shiftKey) {
      router.push(href)
      return
    }
    window.dispatchEvent(new CustomEvent('tessera:quicklook', { detail: quickLook }))
  }

  return (
    <Link href={href} className={className} onClick={onClick}>
      {children}
    </Link>
  )
}
