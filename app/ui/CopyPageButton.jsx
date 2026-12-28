'use client'

import { Check, Copy, FileText } from 'lucide-react'
import { useState } from 'react'

import { trackCopy } from '../../src/lib/track'

// Copies the page's Markdown version, ready to paste into a coding agent.
export default function CopyPageButton({ markdownHref, className = '', iconOnly = false }) {
  const [hasCopied, setHasCopied] = useState(false)

  async function copyPage() {
    try {
      const response = await fetch(markdownHref)
      await navigator.clipboard.writeText(await response.text())
      trackCopy('markdown')
      setHasCopied(true)
      window.setTimeout(() => setHasCopied(false), 1600)
    } catch {
      setHasCopied(false)
    }
  }

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={copyPage}
        title="Copy page as Markdown for your agent"
        aria-label="Copy page as Markdown"
        className={`inline-flex size-8 items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-950 ${className}`}
      >
        {hasCopied ? <Check className="size-4 text-green-600" /> : <FileText className="size-4" />}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={copyPage}
      className={`inline-flex shrink-0 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-950 ${className}`}
    >
      {hasCopied ? <Check className="size-4 text-green-600" /> : <Copy className="size-4" />}
      {hasCopied ? 'Copied' : 'Copy as Markdown'}
    </button>
  )
}
