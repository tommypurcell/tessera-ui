'use client'

import { Check, Link2, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { trackCopy, trackToolControl } from '../../../src/lib/track'
import CodeBlock from '../../ui/CodeBlock'
import PlaygroundPreview from './PlaygroundPreview'
import {
  ACCENT_COLORS,
  DEFAULT_SETTINGS,
  DENSITY_RANGE,
  FONT_CHOICES,
  PREVIEW_LAYOUTS,
  RADIUS_RANGE,
  SHADOW_CHOICES,
  THEME_MODES,
  buildPreviewStyle,
  findChangedLineIndexes,
  findThemeMode,
  pickBrandForeground,
  readSettingsFromQuery,
  renderCliCommands,
  renderDesignJson,
  renderPlaygroundCss,
  writeSettingsToQuery,
} from './playground-theme'
import './playground.css'

const TOOL_ID = 'theme-playground'
const TRACKED_COMPONENT = 'tools/theme-playground'
const HIGHLIGHT_DURATION_MS = 1100

const CODE_TABS = [
  { id: 'css', label: 'CSS', filename: 'theme.css', language: 'css', copyKind: 'css', renderCode: renderPlaygroundCss },
  { id: 'json', label: 'design.json', filename: 'design.json', language: 'json', copyKind: 'json', renderCode: renderDesignJson },
  { id: 'cli', label: 'CLI', filename: 'Terminal', language: 'bash', copyKind: 'command', renderCode: renderCliCommands },
]

function ControlGroup({ label, valueDisplay, children }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-gray-950">{label}</span>
        {valueDisplay && <span className="font-mono text-xs text-gray-500 tabular-nums">{valueDisplay}</span>}
      </div>
      {children}
    </div>
  )
}

function SegmentedControl({ label, options, selectedId, onSelect, renderOptionStyle }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid gap-0.5 rounded-lg border border-gray-200 bg-gray-100 p-0.5"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map(({ id, label: optionLabel, ...optionData }) => {
        const isSelected = id === selectedId
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            data-option={id}
            onClick={() => onSelect(id)}
            style={renderOptionStyle?.(optionData)}
            className={`min-w-0 truncate rounded-md px-1.5 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-gray-950 motion-reduce:transition-none ${
              isSelected ? 'bg-white text-gray-950 shadow-sm ring-1 ring-gray-200' : 'text-gray-600 hover:text-gray-950'
            }`}
          >
            {optionLabel}
          </button>
        )
      })}
    </div>
  )
}

function RangeControl({ label, range, value, valueDisplay, onChange, startLabel, endLabel }) {
  const progressPercent = ((value - range.minimum) / (range.maximum - range.minimum)) * 100
  return (
    <ControlGroup label={label} valueDisplay={valueDisplay}>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={valueDisplay}
        min={range.minimum}
        max={range.maximum}
        step={range.step}
        value={value}
        onChange={(changeEvent) => onChange(Number(changeEvent.target.value))}
        className="playground-range block"
        style={{ '--range-progress': `${progressPercent}%` }}
      />
      {startLabel && (
        <div className="flex justify-between text-xs text-gray-500">
          <span>{startLabel}</span>
          <span>{endLabel}</span>
        </div>
      )}
    </ControlGroup>
  )
}

export default function ThemePlayground() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [hasReadQuery, setHasReadQuery] = useState(false)
  const [activeTabId, setActiveTabId] = useState('css')
  const [highlightedLineIndexes, setHighlightedLineIndexes] = useState([])
  const [hasCopiedLink, setHasCopiedLink] = useState(false)
  const trackedControlsRef = useRef(new Set())
  const isControlChangeRef = useRef(false)
  const highlightTimerId = useRef(null)

  const activeTab = CODE_TABS.find(({ id }) => id === activeTabId)
  const activeCode = useMemo(() => activeTab.renderCode(settings), [activeTab, settings])
  const previousCodeRef = useRef({ code: activeCode, tabId: activeTabId })
  const previewStyle = useMemo(() => buildPreviewStyle(settings), [settings])
  const isDefaultTheme = writeSettingsToQuery(settings) === ''

  // A shared link opens on its theme. Read after mount: the page is statically exported.
  useEffect(() => {
    setSettings(readSettingsFromQuery(window.location.search))
    setHasReadQuery(true)
  }, [])

  useEffect(() => {
    if (!hasReadQuery) {
      return
    }
    const nextUrl = `${window.location.pathname}${writeSettingsToQuery(settings)}${window.location.hash}`
    window.history.replaceState(null, '', nextUrl)
  }, [settings, hasReadQuery])

  // Flash the lines a control just changed. Tab switches and the first query read do not flash.
  useEffect(() => {
    const previousCode = previousCodeRef.current
    previousCodeRef.current = { code: activeCode, tabId: activeTabId }
    if (!isControlChangeRef.current || previousCode.tabId !== activeTabId) {
      return
    }
    isControlChangeRef.current = false
    const changedLineIndexes = findChangedLineIndexes(previousCode.code, activeCode)
    if (changedLineIndexes.length === 0) {
      return
    }
    setHighlightedLineIndexes(changedLineIndexes)
    window.clearTimeout(highlightTimerId.current)
    highlightTimerId.current = window.setTimeout(() => setHighlightedLineIndexes([]), HIGHLIGHT_DURATION_MS)
  }, [activeCode, activeTabId])

  useEffect(() => () => window.clearTimeout(highlightTimerId.current), [])

  function recordControlUse(controlName) {
    if (!trackedControlsRef.current.has(controlName)) {
      trackedControlsRef.current.add(controlName)
      trackToolControl(TOOL_ID, controlName)
    }
  }

  function updateSetting(settingKey, settingValue) {
    recordControlUse(settingKey)
    // The preview layout is not part of the theme, so it never changes the code.
    isControlChangeRef.current = settingKey !== 'layout'
    setSettings((currentSettings) => ({ ...currentSettings, [settingKey]: settingValue }))
  }

  function resetSettings() {
    recordControlUse('reset')
    isControlChangeRef.current = true
    setSettings(DEFAULT_SETTINGS)
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      trackCopy('link', TRACKED_COMPONENT)
      setHasCopiedLink(true)
      window.setTimeout(() => setHasCopiedLink(false), 1600)
    } catch {
      setHasCopiedLink(false)
    }
  }

  const themeMode = findThemeMode(settings.mode)
  const changedLineCount = highlightedLineIndexes.length

  return (
    <main id="main-content" className="mx-auto w-full max-w-[1600px] px-4 py-10 sm:px-6">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-gray-600">Component tool</p>
        <h1 className="mt-2 text-4xl font-medium tracking-tight text-gray-950">Theme Playground</h1>
        <p className="mt-4 text-lg leading-8 text-gray-600">
          Shape a theme with the controls and watch a full app screen follow along. The code updates as you go: copy the CSS variables Tessera components read, or the CLI commands that write them into your project.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[288px_minmax(0,1fr)] min-[85rem]:grid-cols-[288px_minmax(0,1fr)_minmax(0,400px)]">
        <aside aria-label="Theme controls" className="rounded-xl border border-gray-200 bg-white lg:sticky lg:top-20 lg:self-start">
          <div className="flex items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-gray-950">Controls</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={copyShareLink}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-950"
              >
                {hasCopiedLink ? <Check className="size-4 text-green-600" /> : <Link2 className="size-4" />}
                {hasCopiedLink ? 'Copied' : 'Share'}
              </button>
              <button
                type="button"
                onClick={resetSettings}
                disabled={isDefaultTheme}
                className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-950 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCcw className="size-4" />
                Reset
              </button>
            </div>
          </div>

          <div className="space-y-6 p-4">
            <ControlGroup label="Mode">
              <SegmentedControl label="Mode" options={THEME_MODES} selectedId={settings.mode} onSelect={(modeId) => updateSetting('mode', modeId)} />
            </ControlGroup>

            <ControlGroup label="Accent" valueDisplay={ACCENT_COLORS.find(({ id }) => id === settings.accent).hex}>
              <div role="radiogroup" aria-label="Accent" className="grid grid-cols-8 gap-1.5">
                {ACCENT_COLORS.map(({ id, label, hex }) => {
                  const isSelected = id === settings.accent
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={label}
                      title={label}
                      data-option={id}
                      onClick={() => updateSetting('accent', id)}
                      className={`grid aspect-square place-items-center rounded-full ring-offset-2 ring-offset-white transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-950 motion-reduce:transition-none motion-reduce:hover:scale-100 dark:ring-offset-[#151516] ${
                        isSelected ? 'ring-2 ring-gray-950 dark:ring-gray-100' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                    >
                      {isSelected && <Check className="size-3.5" strokeWidth={3} style={{ color: pickBrandForeground(hex) }} />}
                    </button>
                  )
                })}
              </div>
            </ControlGroup>

            <RangeControl
              label="Radius"
              range={RADIUS_RANGE}
              value={settings.radius}
              valueDisplay={`${settings.radius}px`}
              onChange={(radiusNumber) => updateSetting('radius', radiusNumber)}
              startLabel="Square"
              endLabel="Round"
            />

            <RangeControl
              label="Density"
              range={DENSITY_RANGE}
              value={settings.density}
              valueDisplay={`${settings.density}px unit`}
              onChange={(densityNumber) => updateSetting('density', densityNumber)}
              startLabel="Compact"
              endLabel="Roomy"
            />

            <ControlGroup label="Font">
              <SegmentedControl
                label="Font"
                options={FONT_CHOICES}
                selectedId={settings.font}
                onSelect={(fontId) => updateSetting('font', fontId)}
                renderOptionStyle={({ previewValue }) => ({ fontFamily: previewValue })}
              />
            </ControlGroup>

            <ControlGroup label="Shadow">
              <SegmentedControl label="Shadow" options={SHADOW_CHOICES} selectedId={settings.shadow} onSelect={(shadowId) => updateSetting('shadow', shadowId)} />
            </ControlGroup>

            <div className="border-t border-gray-200 pt-5">
              <ControlGroup label="Preview" valueDisplay="not exported">
                <SegmentedControl label="Preview layout" options={PREVIEW_LAYOUTS} selectedId={settings.layout} onSelect={(layoutId) => updateSetting('layout', layoutId)} />
              </ControlGroup>
            </div>
          </div>
        </aside>

        <section aria-label="Live preview" className="min-w-0">
          <div
            data-testid="theme-preview"
            className={`playground-preview theme-fixed overflow-hidden rounded-xl border border-gray-200 ${settings.layout === 'fit' ? 'playground-canvas-dots p-3 sm:p-6' : ''}`}
            style={previewStyle}
          >
            <div
              className={
                settings.layout === 'fit'
                  ? 'mx-auto max-w-[920px] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] [box-shadow:0_30px_60px_-30px_rgb(0_0_0/0.35),0_8px_20px_-12px_rgb(0_0_0/0.15)]'
                  : ''
              }
            >
              <PlaygroundPreview />
            </div>
          </div>
          <p className="mt-3 text-sm text-gray-500">
            Harbor is a made-up app. Every color, corner, font, shadow and spacing step in it reads the variables you are editing ({themeMode.label} mode).
          </p>
        </section>

        <section
          aria-label="Your CSS"
          className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white lg:col-start-2 min-[85rem]:sticky min-[85rem]:top-20 min-[85rem]:col-start-3 min-[85rem]:row-start-1 min-[85rem]:self-start"
        >
          <div className="flex items-center justify-between gap-3 px-4 pt-3">
            <h2 className="text-sm font-semibold text-gray-950">Your CSS</h2>
            <span aria-live="polite" className="text-xs text-amber-700 dark:text-amber-300">
              {changedLineCount > 0 ? `${changedLineCount} ${changedLineCount === 1 ? 'line' : 'lines'} updated` : ''}
            </span>
          </div>
          <div role="tablist" aria-label="Code format" className="mt-1 flex gap-1 border-b border-gray-200 px-3">
            {CODE_TABS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`theme-code-${id}-tab`}
                aria-selected={activeTabId === id}
                aria-controls="theme-code-panel"
                onClick={() => {
                  setActiveTabId(id)
                  setHighlightedLineIndexes([])
                }}
                className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                  activeTabId === id ? 'border-gray-950 text-gray-950 dark:border-gray-100' : 'border-transparent text-gray-500 hover:text-gray-950'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <CodeBlock
            code={activeCode}
            language={activeTab.language}
            filename={activeTab.filename}
            panelId="theme-code-panel"
            labelledBy={`theme-code-${activeTabId}-tab`}
            highlightedLineIndexes={highlightedLineIndexes}
            onCopy={() => trackCopy(activeTab.copyKind, TRACKED_COMPONENT)}
            isCollapsible={false}
            isLineWrapped
            maxHeightClassName="min-[85rem]:max-h-[calc(100vh-15rem)]"
          />
          <p className="border-t border-gray-200 px-4 py-3 text-xs leading-5 text-gray-500">
            {activeTabId === 'cli'
              ? 'Run in your project. theme apply rewrites installed components to read these variables, keeping their old values as fallbacks.'
              : 'Paste after the Tailwind import. Components you installed read these variables once you run npx tessera-ui theme apply.'}
          </p>
        </section>
      </div>
    </main>
  )
}
