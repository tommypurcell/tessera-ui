'use client'

import { Check, Copy, Expand, Hash, Monitor, Pencil, RotateCcw, Smartphone, Tablet } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { trackCopy } from '../../src/lib/track'
import CodeBlock from './CodeBlock'
import ProCodeLock from './ProCodeLock'

const previewWidths = [
  { label: 'Mobile', width: '340px', icon: Smartphone },
  { label: 'Tablet', width: '768px', icon: Tablet },
  { label: 'Full', width: '100%', icon: Monitor },
]

// The preview is a stage, not a strip: short components sit centred in at
// least this much room, on a quiet dotted backdrop instead of a white box.
// On desktop the stage fills what is left of the window under the title and toolbar.
const stageMinimumHeight = { phone: 380, desktop: 420, desktopMaximum: 640, chromeAboveStage: 260 }
const neutralBodyBackgrounds = ['bg-white', 'bg-gray-50', 'bg-gray-100', 'bg-gray-900', 'bg-gray-950', 'bg-black']
const stageStyle = `
html { min-height: 100%; height: 100%; }
html.tessera-stage--light { background: #fafafa radial-gradient(circle, #e4e4e7 1px, transparent 1.2px) 0 0 / 22px 22px; }
html.tessera-stage--dark { background: #0a0a0b radial-gradient(circle, #232326 1px, transparent 1.2px) 0 0 / 22px 22px; }
body { min-height: 100%; box-sizing: border-box; align-items: center; align-content: center; }
body.tessera-stage--transparent { background-color: transparent !important; }
body:not([class*="flex"]):not([class*="grid"]) { display: grid; }
`

const codeFormats = [
  { id: 'html', label: 'HTML' },
  { id: 'jsx', label: 'JSX' },
  { id: 'tsx', label: 'TSX' },
]

function convertHtmlToJsx(htmlMarkup) {
  return htmlMarkup
    .replace(/<!--([\s\S]*?)-->/g, '{/*$1*/}')
    .replace(/\bclass=/g, 'className=')
    .replace(/\bfor=/g, 'htmlFor=')
    .replace(/\btabindex=/gi, 'tabIndex=')
    .replace(/\bstroke-width=/g, 'strokeWidth=')
    .replace(/\bstroke-linecap=/g, 'strokeLinecap=')
    .replace(/\bstroke-linejoin=/g, 'strokeLinejoin=')
    .replace(/\bfill-rule=/g, 'fillRule=')
    .replace(/\bclip-rule=/g, 'clipRule=')
    .replace(
      /<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)([^>]*?)(?<!\/)>/gi,
      '<$1$2 />',
    )
}

function toPascalCase(value) {
  return value
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, character) => character.toUpperCase())
    .replace(/^[a-z]/, (character) => character.toUpperCase())
    .replace(/[^a-zA-Z0-9]/g, '')
}

function indentMarkup(markup) {
  return markup
    .split('\n')
    .map((line) => `      ${line}`)
    .join('\n')
}

function createTsxComponent(markup, componentName) {
  const jsxMarkup = convertHtmlToJsx(markup)
  const componentTypeName = `${componentName}Props`

  return `import type { HTMLAttributes } from 'react'

export type ${componentTypeName} = HTMLAttributes<HTMLDivElement>

export function ${componentName}({ className, ...props }: ${componentTypeName}) {
  return (
    <div className={className} {...props}>
${indentMarkup(jsxMarkup)}
    </div>
  )
}`
}

// `proLock` (a locked Pro piece, see ProCodeLock): no `markup` reaches the
// page, so the preview loads the example file and the Code tab shows the lock.
export default function ComponentPreview({
  component,
  markup,
  tsxMarkup,
  slug,
  themeVisibility,
  proLock = null,
  isOnlyVariant = false,
}) {
  const [previewWidth, setPreviewWidth] = useState('100%')
  const [isPreviewVisible, setIsPreviewVisible] = useState(true)
  const [selectedCodeFormat, setSelectedCodeFormat] = useState('html')
  const [hasCopiedCode, setHasCopiedCode] = useState(false)
  const [previewHeight, setPreviewHeight] = useState(320)
  const [editableHtml, setEditableHtml] = useState(markup)
  const [isEditing, setIsEditing] = useState(false)
  const [replayCount, setReplayCount] = useState(0)
  const iframeReference = useRef(null)
  const stageReference = useRef(null)
  const componentName = toPascalCase(`${slug}-${component.index}${component.dark ? '-dark' : ''}`)

  const formattedCode = useMemo(() => {
    if (selectedCodeFormat === 'jsx') {
      return convertHtmlToJsx(editableHtml)
    }

    if (selectedCodeFormat === 'tsx') {
      return editableHtml === markup
        ? (tsxMarkup ?? createTsxComponent(editableHtml, componentName))
        : createTsxComponent(editableHtml, componentName)
    }

    return editableHtml
  }, [componentName, editableHtml, markup, selectedCodeFormat, tsxMarkup])

  function applyStage(previewDocument) {
    if (previewDocument.getElementById('tessera-stage')) {
      return
    }
    const style = previewDocument.createElement('style')
    style.id = 'tessera-stage'
    style.textContent = stageStyle
    previewDocument.head?.appendChild(style)
    previewDocument.documentElement.classList.add(component.dark ? 'tessera-stage--dark' : 'tessera-stage--light')
    const bodyClasses = previewDocument.body?.classList
    if (bodyClasses && (!/\bbg-/.test(bodyClasses.value) || neutralBodyBackgrounds.some((name) => bodyClasses.contains(name)))) {
      bodyClasses.add('tessera-stage--transparent')
    }
  }

  function openFullscreen() {
    stageReference.current?.requestFullscreen?.()
  }

  function resizePreviewFrame() {
    if (component.wrapper) {
      return
    }

    const previewDocument = iframeReference.current?.contentDocument
    if (!previewDocument) {
      return
    }

    // Original examples can include `dark` on the document element so their
    // dark utility classes are available. The light preview must explicitly
    // opt out; the paired dark variant keeps the class intact.
    if (!component.dark) {
      previewDocument.documentElement.classList.remove('dark')
    }
    applyStage(previewDocument)

    // Measure the body with its stage minimum height lifted: the stretched
    // body is always as tall as the iframe, so the frame could only ever grow.
    const previewBody = previewDocument.body
    if (!previewBody) {
      return
    }
    previewBody.style.minHeight = '0'
    const contentHeight = previewBody.scrollHeight
    previewBody.style.minHeight = ''

    if (contentHeight > 0) {
      const isPhoneScreen = window.matchMedia('(max-width: 639px)').matches
      const desktopStageHeight = Math.min(
        stageMinimumHeight.desktopMaximum,
        Math.max(stageMinimumHeight.desktop, window.innerHeight - stageMinimumHeight.chromeAboveStage),
      )
      setPreviewHeight(Math.max(isPhoneScreen ? stageMinimumHeight.phone : desktopStageHeight, contentHeight))
    }
  }

  useEffect(() => {
    if (!isPreviewVisible || component.wrapper) {
      return undefined
    }

    const timeoutId = window.setTimeout(resizePreviewFrame, 100)
    return () => window.clearTimeout(timeoutId)
  }, [component.wrapper, isPreviewVisible, previewWidth])

  // Re-measure whenever the preview content changes size (fonts and CSS load
  // after the first measurement).
  const resizeObserverReference = useRef(null)
  function handlePreviewLoad() {
    resizePreviewFrame()
    resizeObserverReference.current?.disconnect()
    const previewBody = iframeReference.current?.contentDocument?.body
    if (previewBody && !component.wrapper) {
      resizeObserverReference.current = new ResizeObserver(resizePreviewFrame)
      resizeObserverReference.current.observe(previewBody)
    }
  }
  useEffect(() => () => resizeObserverReference.current?.disconnect(), [])

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(formattedCode)
      trackCopy(selectedCodeFormat)
      setHasCopiedCode(true)
      window.setTimeout(() => setHasCopiedCode(false), 1600)
    } catch {
      setHasCopiedCode(false)
    }
  }

  const tabClass = (isActive) =>
    `rounded-md px-2.5 py-1 text-sm font-medium transition-colors ${isActive ? 'bg-gray-100 text-gray-950' : 'text-gray-500 hover:text-gray-950'}`
  const iconButtonClass = (isActive) =>
    `rounded-md p-1.5 transition-colors ${isActive ? 'bg-gray-100 text-gray-950' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-950'}`

  return (
    <section id={component.id} className={`scroll-mt-24 ${themeVisibility ?? ''}`}>
      {isOnlyVariant ? (
        <h2 className="sr-only">{component.title}</h2>
      ) : (
        <>
          <a href={`#${component.id}`} className="group inline-flex items-center gap-2">
            <h2 className="text-xl font-medium tracking-tight text-gray-950">{component.title}</h2>
            <Hash className="size-4 text-gray-400 opacity-0 transition-opacity group-hover:opacity-100" />
          </a>
          {component.description && <p className="mt-1.5 text-sm text-gray-600">{component.description}</p>}
        </>
      )}

      <div ref={stageReference} className={`${isOnlyVariant ? '' : 'mt-4 '}overflow-hidden rounded-2xl border border-gray-200 [&:fullscreen]:flex [&:fullscreen]:flex-col ${component.dark ? 'bg-[#0a0a0b]' : 'bg-[#fafafa]'}`}>
        <div className="flex items-center justify-between gap-2 border-b border-gray-200 bg-white px-2 py-1.5 dark:bg-[#111112]">
          <div role="tablist" aria-label="Preview or code" className="inline-flex gap-0.5">
            <button type="button" role="tab" aria-selected={isPreviewVisible} onClick={() => setIsPreviewVisible(true)} className={tabClass(isPreviewVisible)}>
              Preview
            </button>
            <button type="button" role="tab" aria-selected={!isPreviewVisible} onClick={() => setIsPreviewVisible(false)} className={tabClass(!isPreviewVisible)}>
              Code
            </button>
          </div>

          <div className="flex items-center gap-0.5">
            {isPreviewVisible && (
              <button
                type="button"
                title="Replay"
                aria-label="Replay preview"
                onClick={() => setReplayCount((count) => count + 1)}
                className={iconButtonClass(false)}
              >
                <RotateCcw className="size-4" />
              </button>
            )}
            {isPreviewVisible && <span aria-hidden="true" className="mx-1 h-4 w-px bg-gray-200 max-sm:hidden" />}
            {isPreviewVisible &&
              previewWidths.map(({ label, width, icon: Icon }) => (
                <button
                  type="button"
                  title={label}
                  aria-label={`${label} preview`}
                  aria-pressed={previewWidth === width}
                  key={width}
                  onClick={() => setPreviewWidth(width)}
                  className={`${iconButtonClass(previewWidth === width)} max-sm:hidden`}
                >
                  <Icon className="size-4" />
                </button>
              ))}
            {isPreviewVisible && <span aria-hidden="true" className="mx-1 h-4 w-px bg-gray-200 max-sm:hidden" />}
            {isPreviewVisible && !proLock && (
            <button
              type="button"
              onClick={copyCode}
              title={`Copy ${selectedCodeFormat.toUpperCase()}`}
              className={iconButtonClass(false)}
              aria-label={`Copy ${selectedCodeFormat.toUpperCase()} code`}
            >
              {hasCopiedCode ? <Check className="size-4 text-green-600" /> : <Copy className="size-4" />}
            </button>
            )}
            {isPreviewVisible && (
              <button type="button" title="Full screen" aria-label="Show preview full screen" onClick={openFullscreen} className={iconButtonClass(false)}>
                <Expand className="size-4" />
              </button>
            )}
          </div>
        </div>
      {isPreviewVisible ? (
        <iframe
          key={replayCount}
          ref={iframeReference}
          {...(proLock ? { src: proLock.exampleSrc } : { srcDoc: editableHtml })}
          title={component.title}
          loading={component.index === 1 && !component.dark ? 'eager' : 'lazy'}
          onLoad={handlePreviewLoad}
          className={`mx-auto block w-full transition-[max-width] duration-300 ${component.wrapper ?? ''} ${component.dark ? 'bg-[#0a0a0b]' : 'preview-frame--light bg-[#fafafa]'} [:fullscreen_&]:h-auto! [:fullscreen_&]:flex-1`}
          style={{
            maxWidth: previewWidth,
            ...(component.wrapper ? {} : { height: `${previewHeight}px` }),
          }}
        />
      ) : proLock ? (
        <ProCodeLock
          component={proLock.component}
          title={component.title}
          repositoryPath={proLock.repositoryPath}
          className="rounded-none border-0"
        />
      ) : (
        <div>
          <div role="tablist" aria-label="Code format" className="flex gap-1 border-b border-gray-200 px-3 pt-2">
            {codeFormats.map(({ id, label }) => (
              <button
                type="button"
                role="tab"
                id={`${component.id}-${id}-tab`}
                aria-selected={selectedCodeFormat === id}
                aria-controls={`${component.id}-code-panel`}
                key={id}
                onClick={() => {
                  setSelectedCodeFormat(id)
                  setIsEditing(false)
                }}
                className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${selectedCodeFormat === id ? 'border-gray-950 text-gray-950 dark:border-gray-100' : 'border-transparent text-gray-500 hover:text-gray-950'}`}
              >
                {label}
              </button>
            ))}
          </div>
          {isEditing ? (
            <div id={`${component.id}-code-panel`} role="tabpanel" aria-labelledby={`${component.id}-html-tab`}>
              <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-4 py-2 text-xs text-gray-500">
                <span>Edit the HTML, then open Preview to see your changes.</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setEditableHtml(markup)}
                    disabled={editableHtml === markup}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset
                  </button>
                  <button type="button" onClick={() => setIsEditing(false)} className="rounded px-2 py-1 font-medium text-gray-700 hover:bg-gray-100">
                    Done
                  </button>
                </div>
              </div>
              <textarea
                value={formattedCode}
                onChange={(event) => setEditableHtml(event.target.value)}
                spellCheck="false"
                aria-label="Edit HTML"
                className="block h-96 w-full resize-y bg-[#fbfbfb] p-5 font-mono text-[13px] leading-6 text-gray-800 outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-inset dark:bg-[#1a1a1b] dark:text-gray-200"
              />
            </div>
          ) : (
            <CodeBlock
              code={formattedCode}
              language={selectedCodeFormat}
              filename={`components/ui/${componentName}.${selectedCodeFormat}`}
              panelId={`${component.id}-code-panel`}
              labelledBy={`${component.id}-${selectedCodeFormat}-tab`}
              actions={
                selectedCodeFormat === 'html' && (
                  <button type="button" onClick={() => setIsEditing(true)} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-950">
                    <Pencil className="size-4" />
                    Edit
                  </button>
                )
              }
            />
          )}
        </div>
      )}
      </div>
    </section>
  )
}
