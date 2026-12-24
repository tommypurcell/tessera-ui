'use client'

import { useState } from 'react'

import CodeBlock from './CodeBlock'

const roleLabels = { component: 'Component', app: 'App', shader: 'Shader', demo: 'Demo only' }

// One tab per source file; demo-only files are marked so nobody pastes them by mistake.
export default function IosCode({ files }) {
  const [active, setActive] = useState(files[0].filename)
  const file = files.find(({ filename }) => filename === active)

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
      {files.length > 1 && (
        <div role="tablist" aria-label="Source files" className="flex gap-1 overflow-x-auto border-b border-gray-200 px-3 pt-2">
          {files.map(({ filename, role }) => (
            <button
              key={filename}
              type="button"
              role="tab"
              id={`file-${filename}-tab`}
              aria-selected={filename === active}
              aria-controls="ios-code-panel"
              onClick={() => setActive(filename)}
              className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${filename === active ? 'border-gray-950 text-gray-950 dark:border-gray-100' : 'border-transparent text-gray-500 hover:text-gray-950'}`}
            >
              {filename}
              {role === 'demo' && <span className="text-xs font-normal text-gray-400">{roleLabels[role]}</span>}
            </button>
          ))}
        </div>
      )}
      <CodeBlock
        key={file.filename}
        code={file.code.replace(/\n$/, '')}
        language={file.language}
        filename={`${file.filename} · ${file.lines} lines`}
        panelId="ios-code-panel"
        labelledBy={`file-${file.filename}-tab`}
      />
    </div>
  )
}
