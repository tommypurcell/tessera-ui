import { CornerProgressCardVariant1 } from './CornerProgressCardVariant1'
import type { CornerProgressCardVariant1Props } from './CornerProgressCardVariant1'

export type CornerProgressCardVariant1DarkProps = CornerProgressCardVariant1Props

/**
 * Dark pairing for CornerProgressCardVariant1. The card carries hand-tuned `dark:` classes (gray-900 card,
 * violet-400 line with a soft glow), so this wrapper only scopes the `dark` variant. Copy both files together.
 */
export function CornerProgressCardVariant1Dark({ className, ...props }: CornerProgressCardVariant1DarkProps) {
  return (
    <div className="dark">
      <CornerProgressCardVariant1 className={className} {...props} />
    </div>
  )
}
