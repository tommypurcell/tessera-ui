'use client'

/*
 * Ported from Arc UI — https://github.com/kuratlielia/uiarc (MIT, Copyright (c) 2026 Elia Kuratli).
 * Rewritten for Tessera with Tailwind classes and plain React (no motion library).
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

/* ================================================================================================
 * Shortcut model. A shortcut is a string such as "mod+shift+k". `mod` is Command on Apple platforms
 * and Ctrl elsewhere, so one binding reads right everywhere. Keys come from the physical key where it
 * matters, so Option+K records as "alt+k" instead of the dead-key character.
 * ============================================================================================== */

export type Platform = 'mac' | 'other'
export type ShortcutToken = {
  /** What the key cap shows. */
  label: string
  /** Physical key id, matched against held keys. */
  id: string
  /** Spoken form for assistive technology. */
  spoken: string
}
type KeyLike = Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>

const MODIFIER_ORDER = ['mod', 'ctrl', 'alt', 'shift', 'meta'] as const
type Modifier = (typeof MODIFIER_ORDER)[number]
const isModifier = (part: string): part is Modifier => (MODIFIER_ORDER as readonly string[]).includes(part)

const CODE_KEYS: Record<string, string> = {
  Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`',
  Space: 'space', Enter: 'enter', NumpadEnter: 'enter', Escape: 'escape', Backspace: 'backspace', Delete: 'delete', Tab: 'tab',
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Home: 'home', End: 'end', PageUp: 'pageup', PageDown: 'pagedown',
}
const MODIFIER_KEYS: Record<string, string> = { Meta: 'meta', OS: 'meta', Control: 'ctrl', Alt: 'alt', AltGraph: 'alt', Shift: 'shift' }

/** The physical key id for an event: "k", "1", "enter", "meta", "shift"... `null` for keys that never make a shortcut, such as Caps Lock. */
export function keyId(event: Pick<KeyboardEvent, 'key' | 'code'>): string | null {
  const { code, key } = event
  if (MODIFIER_KEYS[key]) return MODIFIER_KEYS[key]
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase()
  if (/^Digit\d$/.test(code)) return code.slice(5)
  if (/^Numpad\d$/.test(code)) return code.slice(6)
  if (CODE_KEYS[code]) return CODE_KEYS[code]
  if (/^F\d{1,2}$/.test(key)) return key.toLowerCase()
  if (key === 'CapsLock' || key === 'Fn' || key === 'Dead' || key === 'Unidentified' || key === 'Process') return null
  return key.length === 1 ? key.toLowerCase() : null
}

function splitShortcut(shortcut: string) {
  const parts = shortcut.toLowerCase().split('+').map((part) => part.trim()).filter(Boolean)
  const key = parts.filter((part) => !isModifier(part)).pop() ?? ''
  return { mods: new Set(parts.filter(isModifier)), key }
}

/** One spelling per combination: on a Mac, Command is `mod`; elsewhere, Ctrl is. Modifiers come in a fixed order. */
export function normalizeShortcut(shortcut: string, platform: Platform) {
  const { mods, key } = splitShortcut(shortcut)
  if (platform === 'mac' && mods.delete('meta')) mods.add('mod')
  if (platform === 'other' && mods.delete('ctrl')) mods.add('mod')
  return [...MODIFIER_ORDER.filter((mod) => mods.has(mod)), key].filter(Boolean).join('+')
}

/** Reads a keydown into a shortcut string, or `null` while only modifiers are down. */
export function shortcutFromEvent(event: KeyLike, platform: Platform) {
  const key = keyId(event)
  if (!key || ['meta', 'ctrl', 'alt', 'shift'].includes(key)) return null
  const mods: string[] = []
  if (platform === 'mac' ? event.metaKey : event.ctrlKey) mods.push('mod')
  if (platform === 'mac' ? event.ctrlKey : false) mods.push('ctrl')
  if (event.altKey) mods.push('alt')
  if (event.shiftKey) mods.push('shift')
  if (platform === 'other' && event.metaKey) mods.push('meta')
  return normalizeShortcut([...mods, key].join('+'), platform)
}

/** True when a keydown is this shortcut. Use it to run the action a recorded shortcut is bound to. */
export function matchesShortcut(event: KeyLike, shortcut: string, platform: Platform) {
  const pressed = shortcutFromEvent(event, platform)
  return !!pressed && pressed === normalizeShortcut(shortcut, platform)
}

const MAC_KEYS: Record<string, [string, string]> = {
  enter: ['↩', 'Return'], backspace: ['⌫', 'Delete'], delete: ['⌦', 'Forward delete'], tab: ['⇥', 'Tab'], escape: ['esc', 'Escape'],
}
const SHARED_KEYS: Record<string, [string, string]> = {
  space: ['Space', 'Space'], enter: ['Enter', 'Enter'], escape: ['Esc', 'Escape'], backspace: ['Backspace', 'Backspace'], delete: ['Del', 'Delete'], tab: ['Tab', 'Tab'],
  up: ['↑', 'Up arrow'], down: ['↓', 'Down arrow'], left: ['←', 'Left arrow'], right: ['→', 'Right arrow'], home: ['Home', 'Home'], end: ['End', 'End'], pageup: ['PgUp', 'Page up'], pagedown: ['PgDn', 'Page down'],
  ',': [',', 'Comma'], '.': ['.', 'Period'], '/': ['/', 'Slash'], ';': [';', 'Semicolon'], "'": ["'", 'Quote'], '[': ['[', 'Left bracket'], ']': [']', 'Right bracket'], '\\': ['\\', 'Backslash'], '-': ['-', 'Minus'], '=': ['=', 'Equals'], '`': ['`', 'Backtick'],
}

/** Key caps for a shortcut in platform order: Ctrl Option Shift Command symbols on a Mac, Ctrl Alt Shift Win elsewhere. */
export function shortcutTokens(shortcut: string, platform: Platform): ShortcutToken[] {
  const { mods, key } = splitShortcut(normalizeShortcut(shortcut, platform))
  const tokens: ShortcutToken[] = []
  if (platform === 'mac') {
    if (mods.has('ctrl')) tokens.push({ label: '⌃', id: 'ctrl', spoken: 'Control' })
    if (mods.has('alt')) tokens.push({ label: '⌥', id: 'alt', spoken: 'Option' })
    if (mods.has('shift')) tokens.push({ label: '⇧', id: 'shift', spoken: 'Shift' })
    if (mods.has('mod') || mods.has('meta')) tokens.push({ label: '⌘', id: 'meta', spoken: 'Command' })
  } else {
    if (mods.has('mod') || mods.has('ctrl')) tokens.push({ label: 'Ctrl', id: 'ctrl', spoken: 'Control' })
    if (mods.has('alt')) tokens.push({ label: 'Alt', id: 'alt', spoken: 'Alt' })
    if (mods.has('shift')) tokens.push({ label: 'Shift', id: 'shift', spoken: 'Shift' })
    if (mods.has('meta')) tokens.push({ label: 'Win', id: 'meta', spoken: 'Windows' })
  }
  if (key) {
    const named = (platform === 'mac' ? MAC_KEYS[key] : undefined) ?? SHARED_KEYS[key]
    tokens.push(named ? { label: named[0], id: key, spoken: named[1] } : { label: key.toUpperCase(), id: key, spoken: key.toUpperCase() })
  }
  return tokens
}

/** "⌘⇧K" on a Mac, "Ctrl+Shift+K" elsewhere, plus a spoken form for assistive technology. */
export function formatShortcut(shortcut: string, platform: Platform) {
  const tokens = shortcutTokens(shortcut, platform)
  return {
    text: tokens.map((token) => token.label).join(platform === 'mac' ? '' : '+'),
    spoken: tokens.map((token) => token.spoken).join(' '),
  }
}

const subscribe = () => () => {}
const detectPlatform = (): Platform => {
  if (typeof navigator === 'undefined') return 'mac'
  const hint =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    navigator.userAgent
  return /mac|iphone|ipad|ipod/i.test(hint) ? 'mac' : 'other'
}
/** The viewer's platform. Server renders assume a Mac and settle on the first client render. */
export function usePlatform(override?: Platform): Platform {
  const detected = useSyncExternalStore(subscribe, detectPlatform, () => 'mac' as Platform)
  return override ?? detected
}

/** Fades and scales a key cap in on mount (two frames after, so the transition has a start value). */
function useEntered() {
  const [entered, setEntered] = useState(false)
  useEffect(() => {
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setEntered(true))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [])
  return entered
}

/* ================================================================================================
 * ShortcutKbd and ShortcutKeys
 * ============================================================================================== */

const kbdClass =
  'inline-grid h-[26px] font-sans min-w-[26px] place-items-center rounded-lg border border-b-2 border-gray-600 bg-gray-800 px-[7px] pb-px text-xs leading-none font-medium whitespace-nowrap text-gray-100 tabular-nums transition duration-150 ease-out data-[pressed=true]:translate-y-px data-[pressed=true]:border-b data-[pressed=true]:border-indigo-500 data-[pressed=true]:bg-indigo-500/15 data-[pressed=true]:text-indigo-300 data-[pressed=true]:duration-75 data-[tone=warning]:border-amber-500/60 data-[tone=warning]:bg-amber-500/10 motion-reduce:transition-none motion-reduce:data-[pressed=true]:translate-y-0 data-[size=sm]:h-[22px] data-[size=sm]:min-w-[22px] data-[size=sm]:rounded-md data-[size=sm]:px-[5px]'

export type ShortcutKbdProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  children: ReactNode
  /** Draws the key pushed down and lit, such as while it is held. */
  pressed?: boolean
  size?: 'sm' | 'md'
  /** `warning` tints the cap amber, used while a shortcut waits on a conflict. */
  tone?: 'default' | 'warning'
}

/** A key cap. Use it inline in copy, in menus, or through `ShortcutKeys` for a whole combination. */
export function ShortcutKbd({ children, pressed = false, size = 'md', tone = 'default', className, ...props }: ShortcutKbdProps) {
  return (
    <kbd
      {...props}
      className={[kbdClass, className].filter(Boolean).join(' ')}
      data-size={size}
      data-pressed={pressed || undefined}
      data-tone={tone === 'warning' ? 'warning' : undefined}
    >
      {children}
    </kbd>
  )
}

export type ShortcutKeysProps = {
  shortcut: string
  platform?: Platform
  /** Held key ids; matching caps light up. */
  pressed?: ReadonlySet<string>
  size?: 'sm' | 'md'
  className?: string
}

/** A shortcut as key caps, with a spoken label for assistive technology. */
export function ShortcutKeys({ shortcut, platform: platformProp, pressed, size = 'md', className }: ShortcutKeysProps) {
  const platform = usePlatform(platformProp)
  const tokens = shortcutTokens(shortcut, platform)
  return (
    <span className={['inline-flex flex-none items-center gap-1', className].filter(Boolean).join(' ')} role="img" aria-label={tokens.map((token) => token.spoken).join(' ')}>
      {tokens.map((token, index) => (
        <ShortcutKbd key={`${index}-${token.id}`} size={size} pressed={pressed?.has(token.id)} aria-hidden="true">
          {token.label}
        </ShortcutKbd>
      ))}
    </span>
  )
}

/* ================================================================================================
 * ShortcutRecorder
 * ============================================================================================== */

export type ShortcutBinding = { shortcut: string; label: string }

export type ShortcutRecorderProps = {
  /** Name of the field, shown above it. */
  label: string
  /** Keeps the label for assistive technology but hides it visually. */
  hideLabel?: boolean
  /** Controlled shortcut such as "mod+k"; `null` means unbound. Leave undefined to let the recorder keep its own value. */
  value?: string | null
  /** Starting shortcut when uncontrolled. */
  defaultValue?: string | null
  /** `replaced` is the binding the new shortcut was taken from after "Use anyway", so the caller can unbind it. */
  onValueChange?: (value: string | null, details: { replaced?: ShortcutBinding }) => void
  /** What the reset button restores. Defaults to `defaultValue`. */
  resetValue?: string | null
  /** Shortcuts already in use. Recording one of them asks before taking it. */
  bindings?: ShortcutBinding[]
  /** Also warn about combinations the browser or system keeps, such as Command+W and Command+C. On by default. */
  warnReserved?: boolean
  /** Require Command, Ctrl, or Option (function keys are always allowed). On by default. */
  requireModifier?: boolean
  /** Force Mac or Windows/Linux caps. Detected from the browser by default. */
  platform?: Platform
  placeholder?: string
  /** Hint shown below the field while idle. */
  description?: string
  disabled?: boolean
  id?: string
  className?: string
}

const RESERVED: ShortcutBinding[] = [
  { shortcut: 'mod+w', label: 'Close tab' }, { shortcut: 'mod+t', label: 'New tab' }, { shortcut: 'mod+n', label: 'New window' }, { shortcut: 'mod+q', label: 'Quit' },
  { shortcut: 'mod+l', label: 'Address bar' }, { shortcut: 'mod+r', label: 'Reload' }, { shortcut: 'mod+shift+t', label: 'Reopen tab' },
  { shortcut: 'mod+c', label: 'Copy' }, { shortcut: 'mod+v', label: 'Paste' }, { shortcut: 'mod+x', label: 'Cut' }, { shortcut: 'mod+z', label: 'Undo' }, { shortcut: 'mod+a', label: 'Select all' },
]

type Pending = { shortcut: string; conflict: ShortcutBinding; reserved: boolean }

const controlClass =
  'relative flex h-10 min-w-0 items-center rounded-lg border border-gray-600 bg-gray-900 transition-colors duration-150 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-400/25 data-[state=conflict]:border-amber-400 data-[state=conflict]:ring-amber-400/25 data-[state=idle]:hover:border-gray-100 data-[state=recording]:border-indigo-400 data-[state=recording]:bg-indigo-500/10 motion-reduce:transition-none pointer-coarse:h-11'
const actionClass =
  'grid size-7 flex-none place-items-center rounded-md text-gray-400 transition-colors duration-150 hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none motion-reduce:transition-none pointer-coarse:size-9'
const primaryButtonClass =
  'inline-flex h-7 items-center rounded-md bg-indigo-500 px-2.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-indigo-400 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none motion-reduce:transition-none'
const ghostButtonClass =
  'inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium text-gray-400 transition-colors duration-150 hover:bg-gray-800 hover:text-gray-100 focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:outline-none motion-reduce:transition-none'

const iconProps = { 'aria-hidden': true, xmlns: 'http://www.w3.org/2000/svg', fill: 'none', viewBox: '0 0 24 24', strokeWidth: 1.75, stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

function ResetIcon() {
  return (
    <svg {...iconProps} className="size-4">
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5" />
    </svg>
  )
}
function ClearIcon() {
  return (
    <svg {...iconProps} className="size-4">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  )
}
function KeyboardGlyph() {
  return (
    <svg {...iconProps} className="size-4 flex-none text-indigo-400">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10" />
    </svg>
  )
}

function Cap({ label, pressed, warning }: { label: string; pressed: boolean; warning: boolean }) {
  const entered = useEntered()
  return (
    <span className={`inline-flex transition duration-150 ease-out motion-reduce:transition-none ${entered ? 'scale-100 opacity-100' : 'scale-90 opacity-0 motion-reduce:scale-100'}`}>
      <ShortcutKbd pressed={pressed} tone={warning ? 'warning' : 'default'}>{label}</ShortcutKbd>
    </span>
  )
}

/**
 * A field that records a keyboard shortcut. Press it, then press the combination: held modifiers light up as caps while you
 * build the chord, the finished shortcut settles into place, and a combination that is already taken asks before it is used.
 * Escape cancels, Backspace clears, and the reset button restores the default. Caps follow the platform: Command on a Mac, Ctrl elsewhere.
 */
export function ShortcutRecorder({
  label,
  hideLabel = false,
  value,
  defaultValue = null,
  onValueChange,
  resetValue,
  bindings = [],
  warnReserved = true,
  requireModifier = true,
  platform: platformProp,
  placeholder = 'Record shortcut',
  description,
  disabled = false,
  id,
  className,
}: ShortcutRecorderProps) {
  const platform = usePlatform(platformProp)
  const uid = useId()
  const buttonId = id ?? `${uid}-button`
  const labelId = `${uid}-label`
  const messageId = `${uid}-message`

  const [inner, setInner] = useState<string | null>(defaultValue)
  const current = value !== undefined ? value : inner
  const restoreTo = resetValue !== undefined ? resetValue : defaultValue

  const [recording, setRecording] = useState(false)
  const [live, setLive] = useState<string[]>([])
  const [pending, setPending] = useState<Pending | null>(null)
  const [nudge, setNudge] = useState<string | null>(null)
  const [settled, setSettled] = useState(0)
  const [announcement, setAnnouncement] = useState('')
  const buttonRef = useRef<HTMLButtonElement>(null)

  const spoken = (shortcut: string | null) => (shortcut ? formatShortcut(shortcut, platform).spoken : 'none')

  const commit = useCallback(
    (next: string | null, replaced?: ShortcutBinding) => {
      setPending(null)
      setNudge(null)
      if (value === undefined) setInner(next)
      onValueChange?.(next, { replaced })
      setSettled((count) => count + 1)
      setAnnouncement(next ? `Shortcut set to ${formatShortcut(next, platform).spoken}` : 'Shortcut cleared')
    },
    [onValueChange, platform, value],
  )

  const start = () => {
    if (disabled) return
    setPending(null)
    setNudge(null)
    setLive([])
    setRecording(true)
    setAnnouncement('Recording. Press the new shortcut, or Escape to cancel.')
  }
  const stop = () => {
    setRecording(false)
    setLive([])
  }

  const conflictFor = (shortcut: string): Pending | null => {
    const normal = normalizeShortcut(shortcut, platform)
    if (current && normalizeShortcut(current, platform) === normal) return null
    const taken = bindings.find((binding) => normalizeShortcut(binding.shortcut, platform) === normal)
    if (taken) return { shortcut, conflict: taken, reserved: false }
    const reserved = warnReserved ? RESERVED.find((binding) => normalizeShortcut(binding.shortcut, platform) === normal) : undefined
    return reserved ? { shortcut, conflict: reserved, reserved: true } : null
  }

  const liveMods = (event: ReactKeyboardEvent) => {
    const mods: string[] = []
    if (event.ctrlKey && platform === 'mac') mods.push('ctrl')
    if (event.altKey) mods.push('alt')
    if (event.shiftKey) mods.push('shift')
    if (platform === 'mac' ? event.metaKey : event.ctrlKey) mods.push('mod')
    if (platform === 'other' && event.metaKey) mods.push('meta')
    return mods
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (!recording) {
      if ((event.key === 'Backspace' || event.key === 'Delete') && current) {
        event.preventDefault()
        commit(null)
      }
      return
    }
    // Plain Tab leaves the field, so keyboard users are never trapped.
    if (event.key === 'Tab' && !event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey) {
      stop()
      return
    }
    // The chord belongs to the recorder: keep it from the page's own shortcuts, such as a command menu on Command+K.
    event.preventDefault()
    event.stopPropagation()
    const bare = !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
    if (bare && event.key === 'Escape') {
      stop()
      setAnnouncement('Recording canceled')
      return
    }
    if (bare && (event.key === 'Backspace' || event.key === 'Delete')) {
      stop()
      commit(null)
      return
    }
    const shortcut = shortcutFromEvent(event.nativeEvent, platform)
    if (!shortcut) {
      setLive(liveMods(event))
      return
    }
    const { mods, key } = splitShortcut(shortcut)
    const strong = mods.has('mod') || mods.has('ctrl') || mods.has('alt') || mods.has('meta')
    if (requireModifier && !strong && !/^f\d+$/.test(key)) {
      const hint = platform === 'mac' ? 'Include ⌘, ⌃, or ⌥' : 'Include Ctrl or Alt'
      setNudge(hint)
      setAnnouncement(hint)
      setLive(liveMods(event))
      return
    }
    stop()
    const conflict = conflictFor(shortcut)
    if (conflict) {
      setPending(conflict)
      setAnnouncement(
        `${formatShortcut(shortcut, platform).spoken} is ${conflict.reserved ? 'reserved for' : 'used by'} ${conflict.conflict.label}. Use anyway, or record another.`,
      )
      return
    }
    commit(shortcut)
  }
  function onKeyUp(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (recording) setLive(liveMods(event))
  }

  const shown = pending?.shortcut ?? current
  const tokens = recording ? shortcutTokens(live.join('+'), platform) : shown ? shortcutTokens(shown, platform) : []
  const state = recording ? 'recording' : pending ? 'conflict' : 'idle'
  const canReset = !recording && (pending !== null || (current ?? null) !== (restoreTo ?? null))
  const canClear = !recording && !!current && !pending
  const message = pending
    ? {
        tone: 'warning' as const,
        body: (
          <>
            {pending.reserved ? 'Reserved for' : 'Already used by'} <strong className="font-medium text-gray-100">{pending.conflict.label}</strong>
          </>
        ),
      }
    : nudge
      ? { tone: 'hint' as const, body: <>{nudge}</> }
      : recording
        ? { tone: 'hint' as const, body: <>Esc to cancel, Backspace to clear</> }
        : description
          ? { tone: 'hint' as const, body: <>{description}</> }
          : null

  // Keep the last message mounted while the slot collapses, so the text does not vanish mid-animation.
  const lastMessage = useRef(message)
  if (message) lastMessage.current = message
  const shownMessage = message ?? lastMessage.current

  useEffect(() => {
    if (!settled) return
    const timer = window.setTimeout(() => setSettled(0), 700)
    return () => window.clearTimeout(timer)
  }, [settled])

  return (
    <div className={['grid min-w-0', className].filter(Boolean).join(' ')} data-disabled={disabled || undefined}>
      <span id={labelId} className={hideLabel ? 'sr-only' : 'mb-1.5 justify-self-start text-sm font-medium text-gray-100'}>
        {label}
      </span>
      <div className={`${controlClass} ${disabled ? 'bg-gray-100 opacity-50' : ''}`} data-state={state}>
        <button
          ref={buttonRef}
          id={buttonId}
          type="button"
          disabled={disabled}
          aria-labelledby={`${labelId} ${buttonId}`}
          aria-describedby={message ? messageId : undefined}
          aria-pressed={recording}
          className="flex h-full min-w-0 flex-1 touch-manipulation items-center rounded-lg bg-transparent py-0 ps-2.5 pe-1.5 text-start text-gray-100 outline-none enabled:cursor-pointer disabled:cursor-not-allowed"
          onClick={(event) => {
            if (recording) {
              // A real click (not Space or Enter, which have detail 0) cancels; keys belong to the chord.
              if (event.detail !== 0) {
                stop()
                setAnnouncement('Recording canceled')
              }
              return
            }
            start()
          }}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onBlur={() => {
            if (recording) {
              stop()
              setNudge(null)
            }
          }}
        >
          <span className="sr-only">{recording ? 'Recording' : shown ? spoken(shown) : placeholder}</span>
          <span className="relative flex min-w-0 items-center gap-1" aria-hidden="true">
            {recording ? <KeyboardGlyph /> : null}
            {tokens.map((token) => (
              <Cap key={token.id} label={token.label} pressed={recording || (settled > 0 && !pending)} warning={!!pending} />
            ))}
            {tokens.length === 0 ? (
              <span className={`ps-0.5 text-sm whitespace-nowrap ${recording ? 'text-gray-300' : 'text-gray-400'}`}>{recording ? 'Press keys' : placeholder}</span>
            ) : null}
          </span>
        </button>

        <span className="flex flex-none items-center gap-0.5 pe-1">
          {canReset ? (
            <button
              type="button"
              className={actionClass}
              aria-label={`Reset to ${restoreTo ? formatShortcut(restoreTo, platform).spoken : 'none'}`}
              onClick={() => {
                commit(restoreTo ?? null)
                buttonRef.current?.focus()
              }}
            >
              <ResetIcon />
            </button>
          ) : null}
          {canClear ? (
            <button
              type="button"
              className={actionClass}
              aria-label="Clear shortcut"
              onClick={() => {
                commit(null)
                buttonRef.current?.focus()
              }}
            >
              <ClearIcon />
            </button>
          ) : null}
        </span>
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-[240ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${message ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
        aria-hidden={message ? undefined : true}
      >
        <div className="overflow-hidden">
          {shownMessage ? (
            <div
              id={messageId}
              className={`flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 pt-1.5 text-xs leading-5 ${shownMessage.tone === 'warning' ? 'text-gray-400' : 'text-gray-400'}`}
            >
              <span>
                {shownMessage.tone === 'warning' ? (
                  <span aria-hidden="true" className="me-1.5 ms-px mb-px inline-block size-1.5 rounded-full bg-amber-400 align-middle" />
                ) : null}
                {shownMessage.body}
              </span>
              {pending ? (
                <span className="inline-flex gap-2 pt-1">
                  <button
                    type="button"
                    className={primaryButtonClass}
                    onClick={() => {
                      const taken = pending
                      commit(taken.shortcut, taken.reserved ? undefined : taken.conflict)
                      buttonRef.current?.focus()
                    }}
                  >
                    Use anyway
                  </button>
                  <button
                    type="button"
                    className={ghostButtonClass}
                    onClick={() => {
                      setPending(null)
                      setAnnouncement('Kept the previous shortcut')
                      buttonRef.current?.focus()
                    }}
                  >
                    Cancel
                  </button>
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  )
}

/* ================================================================================================
 * Catalog variant
 * ============================================================================================== */

export type ShortcutRecorderVariant1DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** Replaces the component's default content while preserving its outer container. */
  children?: ReactNode
  /** Transforms the default content without copying the component's internal markup. */
  renderContent?: (defaultContent: ReactNode) => ReactNode
  /** Renders immediately before the main content. */
  before?: ReactNode
  /** Renders immediately after the main content. */
  after?: ReactNode
  /** Selects an application state. The default state preserves the original component UI. */
  state?: TesseraComponentState
  loadingContent?: ReactNode
  emptyContent?: ReactNode
  errorContent?: ReactNode
  /** Heading of the settings card. */
  heading?: string
  /** Supporting copy under the heading. */
  description?: ReactNode
  /** Force Mac or Windows/Linux caps. Detected from the browser by default. */
  platform?: Platform
  /** Called when either shortcut changes, with the field name ("command" or "sidebar"). */
  onShortcutChange?: (field: 'command' | 'sidebar', value: string | null) => void
}

/**
 * Copy-and-own Tailwind component with content slots and explicit application states.
 * Omitting the optional props preserves the original markup and visual design.
 */
export function ShortcutRecorderVariant1Dark({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  heading = 'Keyboard shortcuts',
  description = 'Click a field, then press the keys you want. Backspace clears it.',
  platform,
  onShortcutChange,
  ...props
}: ShortcutRecorderVariant1DarkProps) {
  const [command, setCommand] = useState<string | null>('mod+k')
  const [sidebar, setSidebar] = useState<string | null>('mod+b')

  // Each recorder sees the other shortcut, plus a fixed one, as already taken.
  const commandBindings: ShortcutBinding[] = [
    ...(sidebar ? [{ shortcut: sidebar, label: 'Toggle sidebar' }] : []),
    { shortcut: 'mod+p', label: 'Quick find' },
  ]
  const sidebarBindings: ShortcutBinding[] = [
    ...(command ? [{ shortcut: command, label: 'Open command menu' }] : []),
    { shortcut: 'mod+p', label: 'Quick find' },
  ]

  const defaultContent = (
    <>
      <div className="w-full max-w-md rounded-lg border border-gray-800 bg-gray-900 p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-gray-100">{heading}</h2>
        <p className="mt-1 text-sm leading-relaxed text-gray-400">{description}</p>
        <div className="mt-5 grid gap-5">
          <ShortcutRecorder
            label="Open command menu"
            value={command}
            defaultValue="mod+k"
            platform={platform}
            bindings={commandBindings}
            onValueChange={(next, { replaced }) => {
              setCommand(next)
              onShortcutChange?.('command', next)
              if (replaced?.label === 'Toggle sidebar') {
                setSidebar(null)
                onShortcutChange?.('sidebar', null)
              }
            }}
          />
          <ShortcutRecorder
            label="Toggle sidebar"
            value={sidebar}
            defaultValue="mod+b"
            platform={platform}
            bindings={sidebarBindings}
            description="Works anywhere in the app."
            onValueChange={(next, { replaced }) => {
              setSidebar(next)
              onShortcutChange?.('sidebar', next)
              if (replaced?.label === 'Open command menu') {
                setCommand(null)
                onShortcutChange?.('command', null)
              }
            }}
          />
        </div>
      </div>
    </>
  )
  const content =
    children ??
    (state === 'loading'
      ? (loadingContent ?? <span role="status">Loading…</span>)
      : state === 'empty'
        ? (emptyContent ?? <span>No content available.</span>)
        : state === 'error'
          ? (errorContent ?? <span role="alert">Something went wrong.</span>)
          : renderContent
            ? renderContent(defaultContent)
            : defaultContent)

  return (
    <div className={className} aria-busy={state === 'loading' || undefined} {...props}>
      {before}
      {content}
      {after}
    </div>
  )
}

export default ShortcutRecorderVariant1Dark
