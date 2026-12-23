'use client'

import { useState } from 'react'

// The install command as a line of type, not a box: "$ command [copy]".
export default function CopyLine({ command, className = '' }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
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
        aria-label="Copy install command"
      >
        <span aria-hidden="true">[</span>
        <span aria-live="polite" className="copy-line-word">
          {copied ? 'copied' : 'copy'}
        </span>
        <span aria-hidden="true">]</span>
      </button>
    </div>
  )
}
