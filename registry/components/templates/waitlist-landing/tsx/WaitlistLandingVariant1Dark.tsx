import { WaitlistLandingVariant1 } from './WaitlistLandingVariant1'
import type { WaitlistLandingVariant1Props } from './WaitlistLandingVariant1'

export type WaitlistLandingVariant1DarkProps = WaitlistLandingVariant1Props

/**
 * Dark pairing for WaitlistLandingVariant1. Every surface carries hand-tuned `dark:` classes
 * (gray-950 page, gray-900 cards, violet-400 accent with gray-950 button text for AA contrast),
 * so this wrapper only scopes the `dark` variant to the page. Copy both files together.
 */
export function WaitlistLandingVariant1Dark({ className, ...props }: WaitlistLandingVariant1DarkProps) {
  return (
    <div className="dark">
      <WaitlistLandingVariant1 className={className} {...props} />
    </div>
  )
}
