import type { HTMLAttributes } from 'react'

export type GasFeeTier = {
  id: string
  label: string
  eta: string
  cost: string
  selected?: boolean
}

export type GasFeeSelectorVariant1Props = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title'> & {
  heading?: string
  /** @deprecated Use `heading`. */
  title?: string
  tiers: GasFeeTier[]
  estimatedFeeLabel: string
  estimatedFeeValue: string
  onSelectTier?: (tier: GasFeeTier) => void
}

/**
 * Copy-and-own Tailwind component. Network-fee tier selector taking a real
 * tiers contract — pass your own fee-estimation data instead of hand-editing markup.
 */
export function GasFeeSelectorVariant1({ className, title: deprecatedTitle, heading = deprecatedTitle, tiers, estimatedFeeLabel, estimatedFeeValue, onSelectTier, ...props }: GasFeeSelectorVariant1Props) {
  return (
    <div className={`rounded-xl border border-gray-200 bg-white p-5 ${className ?? ''}`} {...props}>
      <h3 className="text-sm font-semibold text-gray-900">{heading}</h3>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {tiers.map((tier) => (
          <label
            key={tier.id}
            className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg px-2 py-3 ${
              tier.selected ? 'border-2 border-gray-900 bg-gray-50' : 'border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <input type="radio" name="gas-fee" checked={tier.selected ?? false} onChange={() => onSelectTier?.(tier)} className="sr-only" />
            <span className={`text-xs font-medium ${tier.selected ? 'text-gray-900' : 'text-gray-500'}`}>{tier.label}</span>
            <span className="text-sm font-semibold text-gray-900">{tier.eta}</span>
            <span className={`text-xs ${tier.selected ? 'text-gray-500' : 'text-gray-400'}`}>{tier.cost}</span>
          </label>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-sm">
        <span className="text-gray-500">{estimatedFeeLabel}</span>
        <span className="font-medium text-gray-900">{estimatedFeeValue}</span>
      </div>
    </div>
  )
}

/** @deprecated Use `GasFeeSelectorVariant1`. Kept so existing imports keep working. */
export const GasFeeSelector = GasFeeSelectorVariant1
