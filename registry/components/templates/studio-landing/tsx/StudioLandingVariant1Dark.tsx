import { StudioLandingVariant1 } from './StudioLandingVariant1'
import type { StudioLandingVariant1Props } from './StudioLandingVariant1'

export type StudioLandingVariant1DarkProps = StudioLandingVariant1Props

/**
 * Dark pairing for StudioLandingVariant1. Every surface carries hand-tuned `dark:` classes
 * (gray-950 page, gray-900 cards, re-tinted project frames, violet-400 accent with gray-950 button
 * text for AA contrast), so this wrapper only scopes the `dark` variant. Copy both files together.
 */
export function StudioLandingVariant1Dark({ className, ...props }: StudioLandingVariant1DarkProps) {
  return (
    <div className="dark">
      <StudioLandingVariant1 className={className} {...props} />
    </div>
  )
}
