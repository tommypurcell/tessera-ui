'use client'

import { useId, useState, type HTMLAttributes, type ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

const OUTLINE_STAR_PATH =
  'M11.48 3.499a.562.562 0 0 1 1.04 0l2.125 5.111a.563.563 0 0 0 .475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 0 0-.182.557l1.285 5.385a.562.562 0 0 1-.84.61l-4.725-2.885a.562.562 0 0 0-.586 0L6.982 20.54a.562.562 0 0 1-.84-.61l1.285-5.386a.562.562 0 0 0-.182-.557l-4.204-3.602a.562.562 0 0 1 .321-.988l5.518-.442a.563.563 0 0 0 .475-.345L11.48 3.5Z'

const FILLED_STAR_PATH =
  'M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z'

const STAR_ICON_CLASS_NAME =
  'block size-6 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-600'

function calculatePercentage(partCount: number, wholeCount: number) {
  return wholeCount > 0 ? Math.round((partCount / wholeCount) * 100) : 0
}

export type PollsVariant3DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** Accessible name of the rating group (screen readers only). */
  label?: string
  /** Number of stars. */
  maximumRating?: number
  /**
   * Ratings already given by other visitors: the entry at index 0 counts one-star ratings, index 1
   * counts two-star ratings, and so on. Leave out when you have no real counts; no results show then.
   */
  ratingCounts?: number[]
  /**
   * Forces the rating breakdown on (true) or off (false).
   * Left out, it appears after the visitor rates, and only when ratingCounts is given.
   */
  showResults?: boolean
  /** Reports the rating the visitor picked, from 1 to maximumRating. */
  onVote?: (rating: number) => void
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
 * Copy-and-own Tailwind component. The star count, rating counts and the vote callback come in through props.
 */
export function PollsVariant3Dark({
  className,
  label = 'Leave a rating',
  maximumRating = 5,
  ratingCounts,
  showResults,
  onVote,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  ...props
}: PollsVariant3DarkProps) {
  const groupName = useId()
  const [selectedRating, setSelectedRating] = useState(0)
  const hasVoted = selectedRating > 0
  const isShowingResults = (showResults ?? hasVoted) && ratingCounts !== undefined
  const ratingValues = Array.from(
    { length: maximumRating },
    (_unused, ratingIndex) => maximumRating - ratingIndex,
  )
  const countsWithVisitor = ratingValues
    .slice()
    .reverse()
    .map(
      (ratingValue, ratingIndex) =>
        (ratingCounts?.[ratingIndex] ?? 0) + (ratingValue === selectedRating ? 1 : 0),
    )
  const totalCount = countsWithVisitor.reduce(
    (runningTotal, ratingCount) => runningTotal + ratingCount,
    0,
  )

  function selectRating(ratingValue: number) {
    setSelectedRating(ratingValue)
    onVote?.(ratingValue)
  }

  const defaultContent = (
    <>
      <form action="#" onSubmit={(submitEvent) => submitEvent.preventDefault()}>
        <fieldset>
          <legend className="sr-only">{label}</legend>
          <div className="flex flex-row-reverse items-center justify-end gap-1">
            {ratingValues.map((ratingValue) => {
              const isFilled = ratingValue <= selectedRating
              const starInputId = `${groupName}-${ratingValue}`

              return (
                <label
                  key={ratingValue}
                  htmlFor={starInputId}
                  className="text-gray-900 hover:text-yellow-500 dark:text-white hover:[&~label]:text-yellow-500"
                >
                  <input
                    type="radio"
                    name={groupName}
                    value={ratingValue}
                    id={starInputId}
                    checked={selectedRating === ratingValue}
                    onChange={() => selectRating(ratingValue)}
                    className="peer sr-only"
                  />
                  <span className="sr-only">
                    {ratingValue} {ratingValue === 1 ? 'Star' : 'Stars'}
                  </span>
                  {isFilled ? (
                    <svg
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className={`${STAR_ICON_CLASS_NAME} text-yellow-500`}
                    >
                      <path fillRule="evenodd" d={FILLED_STAR_PATH} clipRule="evenodd" />
                    </svg>
                  ) : (
                    <svg
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="1.5"
                      stroke="currentColor"
                      className={STAR_ICON_CLASS_NAME}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d={OUTLINE_STAR_PATH} />
                    </svg>
                  )}
                </label>
              )
            })}
          </div>
        </fieldset>

        {isShowingResults ? (
          <ul className="mt-4 max-w-xs space-y-1 text-sm text-gray-700 dark:text-gray-200">
            {ratingValues.map((ratingValue) => {
              const percentage = calculatePercentage(countsWithVisitor[ratingValue - 1], totalCount)

              return (
                <li key={ratingValue} className="flex items-center gap-2">
                  <span className="w-12 shrink-0">
                    {ratingValue} {ratingValue === 1 ? 'star' : 'stars'}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
                  >
                    <span
                      className="block h-full rounded-full bg-yellow-500 transition-[width] duration-500 motion-reduce:transition-none dark:bg-yellow-400"
                      style={{ width: `${percentage}%` }}
                    ></span>
                  </span>
                  <span className="w-10 shrink-0 text-end">{percentage}%</span>
                </li>
              )
            })}
          </ul>
        ) : null}
      </form>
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
