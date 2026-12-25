import { MosaicObjectHeroVariant1 } from './MosaicObjectHeroVariant1'
import type { MosaicObjectHeroVariant1Props } from './MosaicObjectHeroVariant1'

export type MosaicObjectHeroVariant1DarkProps = MosaicObjectHeroVariant1Props

/**
 * Dark pairing for MosaicObjectHeroVariant1. The hero carries hand-tuned `dark:` classes and switches to
 * its dark tile theme (deeper glazes, glowing grout, a pool of light under the object) when it finds a
 * `.dark` ancestor, so this wrapper only scopes the `dark` variant. Copy both files together.
 */
export function MosaicObjectHeroVariant1Dark({ className, ...props }: MosaicObjectHeroVariant1DarkProps) {
  return (
    <div className="dark">
      <MosaicObjectHeroVariant1 className={className} {...props} />
    </div>
  )
}
