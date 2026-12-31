'use client'

import { useId, useState, type HTMLAttributes, type ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type PollOption = {
  /** Stable identifier reported back through onVote. */
  id: string
  label: string
  /** Votes already cast by other visitors. Leave out when you have no real count. */
  voteCount?: number
}

const DEFAULT_HEADING = 'Where should we go for lunch?'

const DEFAULT_DESCRIPTION =
  'We’re booking a table for the team lunch on Friday. Vote for your favorite before Thursday at noon and we’ll reserve a spot at the winner. Any dietary needs? Add them in the team chat.'

const DEFAULT_OPTIONS: PollOption[] = [
  { id: 'noodle-bar', label: 'Noodle bar' },
  { id: 'taco-truck', label: 'Taco truck' },
  { id: 'salad-place', label: 'Salad place' },
]

const DEFAULT_FOOTER_NOTE = (
  <>
    Ends on <time dateTime="2025-10-31">October 31, 2025</time>
  </>
)

function calculatePercentage(partCount: number, wholeCount: number) {
  return wholeCount > 0 ? Math.round((partCount / wholeCount) * 100) : 0
}

export type PollsVariant2DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** The question. */
  heading?: ReactNode
  /** Supporting text under the question. Pass null to hide it. */
  description?: ReactNode
  /** Answer choices. Results come from each option's voteCount. */
  options?: PollOption[]
  /**
   * Visitors who already answered, used as the 100% mark because each visitor can pick several options.
   * Defaults to the sum of the option vote counts.
   */
  respondentCount?: number
  /** Accessible name of the option group (screen readers only). */
  optionsLabel?: string
  /** Note under the options, such as the closing date. Pass null to hide it. */
  footerNote?: ReactNode
  /**
   * Forces the result bars and percentages on (true) or off (false).
   * Left out, they appear after the visitor votes, and only when real counts were passed
   * (a voteCount on an option, or respondentCount). Without counts, voting only marks the selection.
   */
  showResults?: boolean
  /** onVote reports every checked option id each time a box is toggled. */
  onVote?: (selectedOptionIds: string[]) => void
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
 * Copy-and-own Tailwind component. Content, vote counts and the vote callback come in through props.
 */
export function PollsVariant2Dark({
  className,
  heading = DEFAULT_HEADING,
  description = DEFAULT_DESCRIPTION,
  options = DEFAULT_OPTIONS,
  respondentCount,
  optionsLabel = 'Select an option',
  footerNote = DEFAULT_FOOTER_NOTE,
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
}: PollsVariant2DarkProps) {
  const groupName = useId()
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([])
  const hasVoted = selectedOptionIds.length > 0
  const hasVoteCounts =
    respondentCount !== undefined || options.some(({ voteCount }) => voteCount !== undefined)
  const hasResultsColumn = showResults ?? hasVoteCounts
  const isShowingResults = showResults ?? (hasVoted && hasVoteCounts)
  const optionVoteCounts = options.map(
    ({ id, voteCount = 0 }) => voteCount + (selectedOptionIds.includes(id) ? 1 : 0),
  )
  const baseRespondentCount =
    respondentCount ??
    options.reduce((runningTotal, { voteCount = 0 }) => runningTotal + voteCount, 0)
  const totalCount = baseRespondentCount + (hasVoted ? 1 : 0)

  function toggleOption(optionId: string) {
    const nextSelectedOptionIds = selectedOptionIds.includes(optionId)
      ? selectedOptionIds.filter((selectedId) => selectedId !== optionId)
      : [...selectedOptionIds, optionId]
    setSelectedOptionIds(nextSelectedOptionIds)
    onVote?.(nextSelectedOptionIds)
  }
  const defaultContent = (
    <>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="max-w-prose">
          <h2 className="text-2xl font-semibold text-gray-900 sm:text-3xl dark:text-white">
            {heading}
          </h2>

          {description ? (
            <p className="mt-4 text-pretty text-gray-700 dark:text-gray-200">{description}</p>
          ) : null}
        </div>

        <form className="mt-6 space-y-4" onSubmit={(submitEvent) => submitEvent.preventDefault()}>
          <fieldset className="space-y-4">
            <legend className="sr-only">{optionsLabel}</legend>

            {options.map((option, optionIndex) => {
              const optionInputId = `${groupName}-${option.id}`
              const percentage = calculatePercentage(optionVoteCounts[optionIndex], totalCount)

              return (
                <div key={option.id} className="flex items-center gap-4">
                  <label
                    htmlFor={optionInputId}
                    className="relative block flex-1 overflow-hidden rounded border border-gray-300 px-4 py-2 shadow-sm dark:border-gray-600"
                  >
                    {hasResultsColumn ? (
                      <div
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 rounded bg-gray-100 transition-[width] duration-500 motion-reduce:transition-none dark:bg-gray-800"
                        style={{ width: isShowingResults ? `${percentage}%` : '0%' }}
                      ></div>
                    ) : null}

                    <div className="relative flex items-center gap-4">
                      <input
                        type="checkbox"
                        id={optionInputId}
                        checked={selectedOptionIds.includes(option.id)}
                        onChange={() => toggleOption(option.id)}
                        className="size-5 rounded border-gray-300 shadow-sm dark:border-gray-600"
                      />

                      <span className="font-medium text-gray-900 dark:text-white">
                        {option.label}
                      </span>
                    </div>
                  </label>

                  {hasResultsColumn ? (
                    <span className="min-w-[4ch] text-gray-700 dark:text-gray-200">
                      {isShowingResults ? `${percentage}%` : null}
                    </span>
                  ) : null}
                </div>
              )
            })}
          </fieldset>

          <p role="status" className="sr-only">
            {isShowingResults
              ? `Results are showing. ${totalCount} ${totalCount === 1 ? 'respondent' : 'respondents'}.`
              : ''}
          </p>
        </form>

        {footerNote ? (
          <p className="mt-4 text-sm text-gray-700 dark:text-gray-200">{footerNote}</p>
        ) : null}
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
