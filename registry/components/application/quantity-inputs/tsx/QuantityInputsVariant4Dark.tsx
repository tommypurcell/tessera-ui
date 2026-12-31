'use client'

import { useId, useState } from 'react'
import type { ChangeEvent, HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type QuantityInputsVariant4DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue' | 'onChange'> & {
  /** Current quantity. Pass it (with `onValueChange`) to control the input; omit it to let the component keep its own state. */
  value?: number
  /** Starting quantity when uncontrolled. */
  defaultValue?: number
  /** Smallest allowed quantity. */
  min?: number
  /** Largest allowed quantity. */
  max?: number
  /** How much the minus and plus buttons change the quantity. */
  step?: number
  /** Called with the new, clamped quantity whenever it changes. */
  onValueChange?: (nextValue: number) => void
  /** Replaces the component's default content while preserving its outer container. */
  children?: ReactNode
  /** Transforms the default content without copying the component's internal markup. */
  renderContent?: (defaultContent: ReactNode) => ReactNode
  /** Renders immediately before the main content. */
  before?: ReactNode
  /** Renders immediately after the main content. */
  after?: ReactNode
  /** Selects an application state. The default state preserves the original component UI. */
  state?: TesseraComponentState
  loadingContent?: ReactNode
  emptyContent?: ReactNode
  errorContent?: ReactNode
}

/**
 * Copy-and-own Tailwind component. Add application-specific state and event handlers where needed.
 * Works uncontrolled (`defaultValue`) or controlled (`value` + `onValueChange`).
 */
export function QuantityInputsVariant4Dark({
  className,
  value,
  defaultValue = 1,
  min = 0,
  max,
  step = 1,
  onValueChange,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  ...props
}: QuantityInputsVariant4DarkProps) {
  const quantityInputId = useId()
  const isControlled = value !== undefined
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  const [draftText, setDraftText] = useState<string | null>(null)
  const currentValue = isControlled ? value : uncontrolledValue
  const upperBound = max ?? Number.POSITIVE_INFINITY
  const clampQuantity = (rawQuantity: number) => Math.min(upperBound, Math.max(min, rawQuantity))
  const commitQuantity = (nextQuantity: number) => {
    const clampedQuantity = clampQuantity(nextQuantity)
    if (clampedQuantity === currentValue) return
    if (!isControlled) setUncontrolledValue(clampedQuantity)
    onValueChange?.(clampedQuantity)
  }
  const handleInputChange = (changeEvent: ChangeEvent<HTMLInputElement>) => {
    setDraftText(changeEvent.target.value)
    const parsedQuantity = Number.parseFloat(changeEvent.target.value)
    if (Number.isFinite(parsedQuantity)) commitQuantity(parsedQuantity)
  }
  const defaultContent = (
    <>
      <div>
            <label htmlFor={quantityInputId} className="sr-only"> Quantity </label>
      
            <div className="flex items-center rounded-sm border border-gray-200 dark:border-gray-800">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={currentValue <= min}
                onClick={() => commitQuantity(currentValue - step)}
                className="size-10 leading-10 text-gray-600 transition hover:opacity-75 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-300"
              >
                &minus;
              </button>
      
              <input
                type="number"
                id={quantityInputId}
                value={draftText ?? currentValue}
                min={min}
                max={max}
                step={step}
                onChange={handleInputChange}
                onBlur={() => setDraftText(null)}
                className="h-10 w-16 border-transparent text-center [-moz-appearance:textfield] sm:text-sm dark:bg-gray-900 dark:text-white [&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none"
              />
      
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={currentValue >= upperBound}
                onClick={() => commitQuantity(currentValue + step)}
                className="size-10 leading-10 text-gray-600 transition hover:opacity-75 disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-300"
              >
                +
              </button>
            </div>
          </div>
    </>
  )
  const content =
    children ??
    (state === 'loading'
      ? (loadingContent ?? <span role="status">Loading…</span>)
      : state === 'empty'
        ? (emptyContent ?? <span>No content available.</span>)
        : state === 'error'
          ? (errorContent ?? <span role="alert">Something went wrong.</span>)
          : renderContent
            ? renderContent(defaultContent)
            : defaultContent)

  return (
    <div className={className} aria-busy={state === 'loading' || undefined} {...props}>
      {before}
      {content}
      {after}
    </div>
  )
}
