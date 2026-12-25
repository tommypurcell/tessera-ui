'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

import { trackCopy } from '../../src/lib/track'

export default function CopyCommand({ command, className = '' }) {
  const [hasCopied, setHasCopied] = useState(false)

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(command)
      trackCopy('command')
      setHasCopied(true)
      window.setTimeout(() => setHasCopied(false), 1600)
    } catch {
      setHasCopied(false)
    }
  }

  return (
    <div
      className={`inline-flex min-h-11 max-w-full items-center gap-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 pr-1.5 pl-4 font-mono text-[13px] text-gray-950 ${className}`}
    >
      <span className="text-gray-400 select-none">$</span>
      <code className="min-w-0 grow leading-5 [overflow-wrap:anywhere] sm:overflow-x-auto sm:whitespace-nowrap sm:[scrollbar-width:none]">{command}</code>
      <button
        type="button"
        onClick={copyCommand}
        aria-label="Copy install command"
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 font-sans text-xs font-medium text-gray-500 transition-colors hover:bg-gray-200/70 hover:text-gray-950 dark:hover:bg-white/10"
      >
        {hasCopied ? <Check className="size-4 text-[#2563eb] dark:text-[#60a5fa]" /> : <Copy className="size-4" />}
        <span aria-live="polite" className={hasCopied ? '' : 'sr-only'}>
          {hasCopied ? 'Copied' : 'Copy'}
        </span>
      </button>
    </div>
  )
}
