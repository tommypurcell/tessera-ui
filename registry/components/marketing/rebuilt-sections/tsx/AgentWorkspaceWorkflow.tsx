import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type AgentWorkspaceWorkflowProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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
 */
export function AgentWorkspaceWorkflow({
  className,
  children,
  renderContent,
  before,
  after,
  state = 'default',
  loadingContent,
  emptyContent,
  errorContent,
  ...props
}: AgentWorkspaceWorkflowProps) {
  const defaultContent = (
    <>
      <section
        id="workflow"
        className="scroll-mt-32 border-y border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-900"
      >
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-gray-950 sm:text-4xl dark:text-white">
              From ticket to pull request in three steps
            </h2>
            <p className="mt-4 text-lg leading-8 text-gray-600 dark:text-gray-400">
              The agent searches the registry, composes known sections, and refines inside the
              system. The page feels deliberate because the library already carries hierarchy and
              spacing.
            </p>
          </div>

          <ol className="mt-14 grid gap-6 lg:grid-cols-3">
            {[
              {
                title: 'Search by intent',
                body: 'The agent reads component metadata and picks patterns by purpose, not by guessing structure from screenshots.',
                code: [
                  '$ tessera search "pricing yearly toggle"',
                  'pricing-3        0.94',
                  'billing-toggle-1 0.91',
                  'pricing-1        0.72',
                ],
              },
              {
                title: 'Compose saved sections',
                body: 'Every visible block comes from a registry component, so the page stays coherent and reviewable.',
                code: [
                  'import { Pricing3 } from "@/ui/pricing"',
                  'import { BillingToggle } from "@/ui/billing"',
                  '',
                  '<Pricing3 plans={plans} />',
                ],
              },
              {
                title: 'Refine inside the system',
                body: 'When a page needs a stronger section, the fix is saved back to the library and reused everywhere.',
                code: [
                  '$ tessera validate',
                  '✓ registry schema   148 entries',
                  '✓ prop contracts    0 changes',
                  '✓ typecheck         0 errors',
                ],
              },
            ].map((step, index) => (
              <li
                key={step.title}
                className="flex min-w-0 flex-col rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-950"
              >
                <span className="text-sm font-medium text-blue-600 tabular-nums dark:text-blue-400">
                  Step {index + 1}
                </span>
                <h3 className="mt-2 text-lg font-semibold text-gray-950 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-base leading-7 text-gray-600 dark:text-gray-400">
                  {step.body}
                </p>
                <div className="mt-auto pt-6">
                  <pre className="overflow-x-auto rounded-lg bg-gray-950 p-4 font-mono text-xs leading-6 text-gray-300 ring-1 ring-gray-950 dark:bg-gray-900 dark:ring-gray-800">
                    {step.code.join('\n')}
                  </pre>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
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
