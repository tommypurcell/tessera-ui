'use client'

import { useState } from 'react'

import { trackCopy } from '../../../src/lib/track'

// The install command as a line of type with a small pill to copy it:
// "$ command  [ Copy ]". The pill reads "Copied" for a moment after a click.
export default function CopyLine({ command, className = '' }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
      trackCopy('init')
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className={`copy-line ${className}`} data-copied={copied || undefined}>
      <span className="copy-line-prompt" aria-hidden="true">
        $
      </span>
      <code className="copy-line-code">{command}</code>
      <button
        type="button"
        onClick={copy}
        className="copy-line-button"
        aria-label={copied ? 'Copied install command' : 'Copy install command'}
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          {copied ? (
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <>
              <rect x="5.5" y="5.5" width="8" height="8" rx="1.6" />
              <path d="M10.5 5.5V3.9A1.4 1.4 0 0 0 9.1 2.5H3.9A1.4 1.4 0 0 0 2.5 3.9v5.2a1.4 1.4 0 0 0 1.4 1.4h1.6" strokeLinecap="round" />
            </>
          )}
        </svg>
        <span aria-live="polite" className="copy-line-word">
          {copied ? 'Copied' : 'Copy'}
        </span>
      </button>
    </div>
  )
}
