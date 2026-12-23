'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

export default function CopyCommand({ command }) {
  const [hasCopied, setHasCopied] = useState(false)

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(command)
      setHasCopied(true)
      window.setTimeout(() => setHasCopied(false), 1600)
    } catch {
      setHasCopied(false)
    }
  }

  return (
    <div className="inline-flex max-w-full items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 py-2.5 pr-2.5 pl-4 font-mono text-sm text-gray-950">
      <span className="text-gray-400 select-none">$</span>
      <code className="truncate">{command}</code>
      <button
        type="button"
        onClick={copyCommand}
        aria-label="Copy install command"
        className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-950"
      >
        {hasCopied ? <Check className="size-4 text-green-600" /> : <Copy className="size-4" />}
      </button>
    </div>
  )
}
