import { GestureSheetVariant1 } from './GestureSheetVariant1'
import type { GestureSheetVariant1Props } from './GestureSheetVariant1'

export type GestureSheetVariant1DarkProps = GestureSheetVariant1Props

/**
 * Dark pairing for GestureSheetVariant1. Every surface carries hand-tuned `dark:` classes (gray-950 app,
 * gray-900 sheet, violet-400 accent with gray-950 button text), so this wrapper only scopes the `dark`
 * variant. Copy both files together.
 */
export function GestureSheetVariant1Dark({ className, ...props }: GestureSheetVariant1DarkProps) {
  return (
    <div className="dark">
      <GestureSheetVariant1 className={className} {...props} />
    </div>
  )
}
