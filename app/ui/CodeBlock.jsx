'use client'

import { Check, ChevronDown, Copy, FileCode2 } from 'lucide-react'
import { useState } from 'react'

import { trackCopy } from '../../src/lib/track'

const collapsedLineCount = 18

const keywords = new Set([
  'import', 'export', 'from', 'as', 'type', 'interface', 'extends', 'function', 'return', 'const', 'let',
  'var', 'if', 'else', 'default', 'new', 'typeof', 'null', 'undefined', 'true', 'false',
])

const swiftKeywords = new Set([
  'import', 'struct', 'class', 'final', 'enum', 'case', 'extension', 'protocol', 'func', 'let', 'var', 'return',
  'if', 'else', 'guard', 'switch', 'default', 'for', 'in', 'while', 'repeat', 'break', 'continue', 'some', 'any',
  'private', 'fileprivate', 'public', 'internal', 'static', 'mutating', 'inout', 'init', 'self', 'Self', 'nil',
  'true', 'false', 'async', 'await', 'try', 'throws', 'where', 'as', 'is', 'typealias', 'get', 'set', 'defer',
  // Metal shading language
  'float', 'float2', 'float3', 'float4', 'half', 'half4', 'constant', 'device', 'using', 'namespace',
])

// One pass over the source: comments, strings, tags/attributes, keywords and
// capitalised names (types and components). Good enough for HTML, JSX, TSX and Swift.
const tokenPattern =
  /(<!--[\s\S]*?-->|\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(<\/?[A-Za-z][\w.-]*|\/?>)|([A-Za-z_:@-][\w:.-]*)(?==)|\b([A-Za-z_$][\w$]*)\b/g

// CSS and shell need their own pass: at-rules, custom properties, values, # comments.
const cssTokenPattern =
  /(\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(@[\w-]+|:root\b)|(--[\w-]+)|(#[0-9a-fA-F]{3,8}\b|-?\d*\.?\d+(?:rem|px|em|%)?)/g
const shellTokenPattern =
  /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(\b(?:npx|cat|JSON)\b)|(--?[a-z][\w-]*)|(<<)/g
const languagePatterns = { css: cssTokenPattern, bash: shellTokenPattern }
const languageKinds = ['comment', 'string', 'keyword', 'attribute', 'type']

function tokenizeWithPattern(code, pattern) {
  const tokens = []
  let lastIndex = 0
  for (const match of code.matchAll(pattern)) {
    if (match.index > lastIndex) {
      tokens.push({ text: code.slice(lastIndex, match.index) })
    }
    const groupIndex = match.slice(1).findIndex((groupText) => groupText !== undefined)
    tokens.push({ text: match[0], kind: languageKinds[groupIndex] })
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < code.length) {
    tokens.push({ text: code.slice(lastIndex) })
  }
  return tokens
}

function tokenize(code, language) {
  if (languagePatterns[language]) {
    return tokenizeWithPattern(code, languagePatterns[language])
  }
  const tokens = []
  let lastIndex = 0
  for (const match of code.matchAll(tokenPattern)) {
    if (match.index > lastIndex) {
      tokens.push({ text: code.slice(lastIndex, match.index) })
    }
    const [text, comment, string, tag, attribute, matchedWord] = match
    const word = language === 'html' ? undefined : matchedWord
    let kind
    if (comment) {kind = 'comment'}
    else if (string) {kind = 'string'}
    else if (tag && language !== 'swift' && language !== 'metal') {kind = 'tag'}
    else if (attribute) {kind = 'attribute'}
    else if (word && (language === 'swift' || language === 'metal' ? swiftKeywords : keywords).has(word)) {kind = 'keyword'}
    else if (word && /^[A-Z]/.test(word)) {kind = 'type'}
    tokens.push({ text, kind })
    lastIndex = match.index + text.length
  }
  if (lastIndex < code.length) {
    tokens.push({ text: code.slice(lastIndex) })
  }
  return tokens
}

// Split tokens into lines so each line can carry its number.
function toLines(tokens) {
  const lines = [[]]
  for (const token of tokens) {
    token.text.split('\n').forEach((part, index) => {
      if (index > 0) {lines.push([])}
      if (part) {lines[lines.length - 1].push({ ...token, text: part })}
    })
  }
  return lines
}

const tokenClasses = {
  comment: 'italic text-gray-400 dark:text-gray-500',
  string: 'text-emerald-700 dark:text-[#a5d6a7]',
  tag: 'text-sky-700 dark:text-[#7cc4fa]',
  attribute: 'text-amber-700 dark:text-[#f0c987]',
  keyword: 'text-fuchsia-700 dark:text-[#f2a7e0]',
  type: 'text-indigo-700 dark:text-[#9cb8ff]',
}

// `highlightedLineIndexes` tints those lines (the theme playground flashes changed lines).
// `onCopy` replaces the default copy event; `isCollapsible={false}` always shows every line;
// `isLineWrapped` wraps long lines instead of scrolling sideways (narrow panels).
export default function CodeBlock({
  code,
  language,
  filename,
  panelId,
  labelledBy,
  actions,
  highlightedLineIndexes = [],
  onCopy,
  isCollapsible = true,
  maxHeightClassName = '',
  isLineWrapped = false,
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [hasCopied, setHasCopied] = useState(false)
  const lines = toLines(tokenize(code, language))
  const canCollapse = isCollapsible && lines.length > collapsedLineCount
  const highlightedLineSet = new Set(highlightedLineIndexes)
  const visibleLines = canCollapse && !isExpanded ? lines.slice(0, collapsedLineCount) : lines

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      if (onCopy) {
        onCopy()
      } else {
        trackCopy(language)
      }
      setHasCopied(true)
      window.setTimeout(() => setHasCopied(false), 1600)
    } catch {
      setHasCopied(false)
    }
  }

  return (
    <div id={panelId} role="tabpanel" aria-labelledby={labelledBy}>
      <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-4 py-3">
        <span className="flex min-w-0 items-center gap-2 font-mono text-sm text-gray-600">
          <FileCode2 className="size-4 shrink-0" />
          <span className="truncate">{filename}</span>
        </span>
        <div className="flex shrink-0 items-center gap-1">
          {actions}
          <button
            type="button"
            onClick={copyCode}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-950"
          >
            {hasCopied ? <Check className="size-4 text-green-600" /> : <Copy className="size-4" />}
            {hasCopied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      <div className="relative">
        <pre className={`overflow-x-auto ${maxHeightClassName} bg-[#fbfbfb] py-4 font-mono text-[13px] leading-6 text-gray-800 dark:bg-[#1a1a1b] dark:text-gray-200`}>
          <code className="grid">
            {visibleLines.map((line, lineIndex) => (
              <span
                key={lineIndex}
                data-highlighted={highlightedLineSet.has(lineIndex) || undefined}
                className="flex transition-colors duration-700 ease-out motion-reduce:transition-none data-highlighted:bg-amber-200/60 data-highlighted:duration-100 dark:data-highlighted:bg-amber-300/15"
              >
                <span className="w-12 shrink-0 pr-4 text-right text-gray-400 select-none dark:text-gray-600">{lineIndex + 1}</span>
                <span className={isLineWrapped ? 'min-w-0 pr-4 break-words whitespace-pre-wrap' : 'pr-6 whitespace-pre'}>
                  {line.map((token, tokenIndex) =>
                    token.kind ? (
                      <span key={tokenIndex} className={tokenClasses[token.kind]}>{token.text}</span>
                    ) : (
                      token.text
                    ),
                  )}
                </span>
              </span>
            ))}
          </code>
        </pre>
        {canCollapse && !isExpanded && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#fbfbfb] to-transparent dark:from-[#1a1a1b]" />
        )}
      </div>
      {canCollapse && (
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex w-full items-center justify-center gap-1.5 border-t border-gray-200 py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-950"
        >
          {isExpanded ? 'Show less' : `Show all ${lines.length} lines`}
          <ChevronDown className={`size-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
        </button>
      )}
    </div>
  )
}
