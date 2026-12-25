import { LiquidDistortionCardVariant1 } from './LiquidDistortionCardVariant1'
import type { LiquidDistortionCardVariant1Props } from './LiquidDistortionCardVariant1'

export type LiquidDistortionCardVariant1DarkProps = LiquidDistortionCardVariant1Props

/**
 * Dark pairing for LiquidDistortionCardVariant1. The cards carry hand-tuned `dark:` classes (gray-900 card,
 * gray-300 copy, violet-300 links) and the artwork is the same in both, so this wrapper only scopes the
 * `dark` variant. Copy both files together.
 */
export function LiquidDistortionCardVariant1Dark({ className, ...props }: LiquidDistortionCardVariant1DarkProps) {
  return (
    <div className="dark">
      <LiquidDistortionCardVariant1 className={className} {...props} />
    </div>
  )
}
