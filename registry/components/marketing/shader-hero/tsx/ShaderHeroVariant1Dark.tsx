import { ShaderHeroVariant1 } from './ShaderHeroVariant1'
import type { ShaderHeroVariant1Props } from './ShaderHeroVariant1'

export type ShaderHeroVariant1DarkProps = ShaderHeroVariant1Props

/**
 * Dark pairing for ShaderHeroVariant1. The hero carries hand-tuned `dark:` classes and switches to its
 * dark shader palette when it finds a `.dark` ancestor, so this wrapper only scopes the `dark` variant.
 * Copy both files together.
 */
export function ShaderHeroVariant1Dark({ className, ...props }: ShaderHeroVariant1DarkProps) {
  return (
    <div className="dark">
      <ShaderHeroVariant1 className={className} {...props} />
    </div>
  )
}
