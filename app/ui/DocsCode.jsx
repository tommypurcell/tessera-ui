'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

const shellLanguages = new Set(['sh', 'bash', 'shell'])

// A code sample in the docs. Shell samples show a prompt that isn't copied.
export default function DocsCode({ code, language }) {
  const [hasCopied, setHasCopied] = useState(false)
  const isShell = shellLanguages.has(language)
  const lines = code.split('\n')

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setHasCopied(true)
      window.setTimeout(() => setHasCopied(false), 1600)
    } catch {
      setHasCopied(false)
    }
  }

  return (
    <div className="mt-5 flex items-start overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
      <pre className="min-w-0 flex-1 overflow-x-auto py-3.5 pl-4 font-mono text-[13px] leading-6 text-gray-900">
        <code className="grid">
          {lines.map((line, index) => (
            <span key={index} className="pr-4 whitespace-pre">
              {isShell && line && <span className="text-gray-400 select-none">$ </span>}
              {line || ' '}
            </span>
          ))}
        </code>
      </pre>
      <button
        type="button"
        onClick={copyCode}
        aria-label={hasCopied ? 'Copied' : 'Copy code'}
        className="m-2 shrink-0 rounded-md p-1.5 text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-950"
      >
        {hasCopied ? <Check className="size-4 text-green-600" /> : <Copy className="size-4" />}
      </button>
    </div>
  )
}
