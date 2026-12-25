import { useEffect, useRef, useState } from 'react'

export type UndoMessage = {
  id: string
  from: string
  initials: string
  subject: string
  preview: string
  time: string
}

export type UndoToastVariant1DarkProps = {
  messages?: UndoMessage[]
  /** How long the Undo window stays open, in milliseconds. */
  duration?: number
  /** Called when a toast drains without Undo, i.e. the delete is final. */
  onCommit?: (id: string) => void
  className?: string
}

type Toast = { key: number; messageId: string; from: string; restored: boolean; leaving: boolean }

const defaultMessages: UndoMessage[] = [
  { id: 'm1', from: 'Priya Raman', initials: 'PR', subject: 'Q1 launch checklist', preview: 'Pulled the final copy into the doc, can you sign off before noon?', time: '9:41 AM' },
  { id: 'm2', from: 'Marcus Feld', initials: 'MF', subject: 'Re: Invoice #4821', preview: 'Paid this morning, receipt attached for your records.', time: '8:15 AM' },
  { id: 'm3', from: 'Dana Whitfield', initials: 'DW', subject: 'Design review moved to Thursday', preview: "Room 4B, same time. I'll bring the printed flows.", time: 'Yesterday' },
]

function ToastItem({ toast, duration, onUndo, onDone }: { toast: Toast; duration: number; onUndo: () => void; onDone: () => void }) {
  const [shown, setShown] = useState(false)
  const doneRef = useRef(onDone)

  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    const t = setTimeout(() => doneRef.current(), toast.restored ? 1800 : duration)
    return () => clearTimeout(t)
  }, [toast.restored, duration])

  const hidden = !shown || toast.leaving
  return (
    <div className={`relative overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-all duration-200 ease-out ${hidden ? 'translate-y-1 opacity-0' : ''}`}>
      <div className="flex items-center gap-3 py-2.5 pr-2 pl-3.5">
        {toast.restored ? (
          <svg className="size-4 shrink-0 text-green-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.86-9.86a.75.75 0 0 0-1.22-.88l-3.24 4.5-1.6-1.6a.75.75 0 1 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.09l3.73-5.24Z" clipRule="evenodd" />
          </svg>
        ) : (
          <svg className="size-4 shrink-0 text-gray-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.44c-.8.08-1.58.17-2.37.29a.75.75 0 1 0 .23 1.48l.15-.02.84 10.52A2.75 2.75 0 0 0 7.59 19h4.82a2.75 2.75 0 0 0 2.74-2.54l.84-10.52.15.02a.75.75 0 0 0 .23-1.48c-.79-.12-1.58-.21-2.37-.29v-.44A2.75 2.75 0 0 0 11.25 1h-2.5Z" clipRule="evenodd" />
          </svg>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-100">{toast.restored ? 'Restored' : 'Message deleted'}</p>
          <p className="truncate text-xs text-gray-400">From {toast.from}</p>
        </div>
        {!toast.restored && (
          <button type="button" onClick={onUndo} className="rounded-md px-2.5 py-1.5 text-xs font-medium text-blue-400 hover:bg-blue-500/10 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:outline-none">
            Undo
          </button>
        )}
      </div>
      <div
        className="absolute bottom-0 left-0 h-0.5 bg-blue-500"
        style={{
          width: shown && !toast.restored ? '0%' : '100%',
          opacity: toast.restored ? 0 : 1,
          transition: toast.restored ? 'opacity 200ms' : `width ${duration}ms linear`,
        }}
      ></div>
    </div>
  )
}

/**
 * Copy-and-own Tailwind component. Delete-with-undo toast: deleting a row raises a toast with a
 * draining progress bar; Undo restores the row in place, and toasts stack in click order.
 */
export function UndoToastVariant1Dark({ messages = defaultMessages, duration = 6000, onCommit, className }: UndoToastVariant1DarkProps) {
  const [gone, setGone] = useState<Record<string, boolean>>({})
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextKey = useRef(0)
  const remaining = messages.filter((m) => !gone[m.id])

  const remove = (key: number) => {
    setToasts((list) => list.map((t) => (t.key === key ? { ...t, leaving: true } : t)))
    setTimeout(() => setToasts((list) => list.filter((t) => t.key !== key)), 200)
  }

  const deleteNext = () => {
    const target = remaining[0]
    if (!target) return
    setGone((g) => ({ ...g, [target.id]: true }))
    setToasts((list) => [...list, { key: nextKey.current++, messageId: target.id, from: target.from, restored: false, leaving: false }])
  }

  const undo = (toast: Toast) => {
    setGone((g) => ({ ...g, [toast.messageId]: false }))
    setToasts((list) => list.map((t) => (t.key === toast.key ? { ...t, restored: true } : t)))
  }

  return (
    <div className={`min-h-[26rem] ${className ?? ''}`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-gray-100">
          Inbox <span className="ml-1 text-xs text-gray-400 tabular-nums">{remaining.length}</span>
        </p>
        <button type="button" onClick={deleteNext} disabled={remaining.length === 0} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-gray-800 bg-gray-900 px-3 text-xs font-medium text-gray-300 shadow-sm shadow-black/20 hover:bg-gray-800/60 disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 focus-visible:outline-none">
          <svg className="size-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.44c-.8.08-1.58.17-2.37.29a.75.75 0 1 0 .23 1.48l.15-.02.84 10.52A2.75 2.75 0 0 0 7.59 19h4.82a2.75 2.75 0 0 0 2.74-2.54l.84-10.52.15.02a.75.75 0 0 0 .23-1.48c-.79-.12-1.58-.21-2.37-.29v-.44A2.75 2.75 0 0 0 11.25 1h-2.5Z" clipRule="evenodd" />
          </svg>
          Delete message
        </button>
      </div>

      <ul className="mt-3 overflow-hidden rounded-xl border border-gray-800 bg-gray-900">
        {messages.map((m) => {
          const isGone = !!gone[m.id]
          const first = remaining[0]?.id === m.id
          return (
            <li
              key={m.id}
              aria-hidden={isGone}
              className={`grid transition-all duration-300 ease-out ${isGone ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'} ${!isGone && !first ? 'border-t border-gray-800' : ''}`}
            >
              <div className="overflow-hidden">
                <div className="flex gap-3 px-4 py-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gray-800 text-xs font-medium text-gray-300">{m.initials}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-gray-100">{m.from}</span>
                      <span className="text-xs text-gray-400 tabular-nums">{m.time}</span>
                    </p>
                    <p className="truncate text-xs text-gray-300">{m.subject}</p>
                    <p className="truncate text-xs text-gray-400">{m.preview}</p>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
        {remaining.length === 0 && <li className="px-4 py-8 text-center text-xs text-gray-400">Inbox zero. Nothing left to delete.</li>}
      </ul>

      <div className="mt-4 flex flex-col gap-2" role="region" aria-label="Notifications" aria-live="polite">
        {toasts.map((t) => (
          <ToastItem
            key={t.key}
            toast={t}
            duration={duration}
            onUndo={() => undo(t)}
            onDone={() => {
              if (!t.restored) onCommit?.(t.messageId)
              remove(t.key)
            }}
          />
        ))}
      </div>
    </div>
  )
}
