import type { HTMLAttributes, ReactNode } from 'react'

export type ToggleGroupMultiItem = {
  /** Stable identifier included in the onChange array when active. */
  value: string
  /** Accessible label announced to assistive tech. */
  label: string
  /** Visible content (glyph or short text). */
  content: ReactNode
}

export type ToggleGroupVariant2Props = Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> & {
  /** Group label announced to assistive tech (aria-label on the container). */
  label: string
  items: ToggleGroupMultiItem[]
  /** Currently active values (multi-select). */
  values: string[]
  onChange?: (values: string[]) => void
}

/**
 * Copy-and-own Tailwind component. Connected multi-select toggle group (e.g. a
 * bold/italic/underline formatting toolbar). Each item toggles independently and
 * onChange returns the full array of active values.
 */
export function ToggleGroupVariant2({
  className,
  label,
  items,
  values,
  onChange,
  ...props
}: ToggleGroupVariant2Props) {
  const toggle = (value: string) =>
    onChange?.(values.includes(value) ? values.filter((v) => v !== value) : [...values, value])

  return (
    <div role="group" aria-label={label} className={`inline-flex ${className ?? ''}`} {...props}>
      {items.map((item, index) => {
        const pressed = values.includes(item.value)
        const first = index === 0
        const last = index === items.length - 1
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={pressed}
            aria-label={item.label}
            onClick={() => toggle(item.value)}
            className={`inline-flex size-9 items-center justify-center border border-gray-200 transition-colors focus:z-10 focus:ring-2 focus:ring-blue-500 focus:outline-none ${
              first ? 'rounded-s-md' : '-ms-px'
            } ${last ? 'rounded-e-md' : ''} ${
              pressed ? 'bg-blue-50 text-blue-700' : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            {item.content}
          </button>
        )
      })}
    </div>
  )
}

/** @deprecated Use `ToggleGroupVariant2`. Kept so existing imports keep working. */
export const ToggleGroup = ToggleGroupVariant2
