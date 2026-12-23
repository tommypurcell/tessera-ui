'use client'

import { useState, type HTMLAttributes, type ReactNode } from 'react'
import {
  BillingPrice,
  BillingToggle,
} from '../../../application/billing-toggle/tsx/BillingToggleVariant1'
import {
  BillingPrice as BillingPriceDark,
  BillingToggle as BillingToggleDark,
} from '../../../application/billing-toggle/tsx/BillingToggleVariant1Dark'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type AgentWorkspacePricingProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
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

type Period = 'monthly' | 'yearly'

const billingOptions = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly', badge: 'Save 20%', activeBadge: '2 months free' },
]

const plans: Array<{
  name: string
  description: string
  prices: Record<Period, { amount: number; was?: number; period: string }> | null
  priceNote?: string
  features: string[]
  cta: string
  featured?: boolean
}> = [
  {
    name: 'Starter',
    description: 'For solo builders trying a registry-first workflow.',
    prices: {
      monthly: { amount: 0, period: 'free forever' },
      yearly: { amount: 0, period: 'free forever' },
    },
    features: [
      '3 active projects',
      'Public Tessera registry',
      'Claude Code and Cursor',
      'Community support',
    ],
    cta: 'Start free',
  },
  {
    name: 'Team',
    description: 'For product teams that ship agent-built UI every week.',
    prices: {
      monthly: { amount: 30, period: 'per seat / month' },
      yearly: { amount: 24, was: 30, period: 'per seat / month, billed yearly' },
    },
    features: [
      'Unlimited projects',
      'Private registry sync',
      'Validation on every pull request',
      'Priority support',
    ],
    cta: 'Start 14-day trial',
    featured: true,
  },
  {
    name: 'Enterprise',
    description: 'For organizations governing a design system across teams.',
    prices: null,
    priceNote: 'Annual contract',
    features: ['SSO and audit log', 'Multiple registries', 'Dedicated onboarding', 'Uptime SLA'],
    cta: 'Talk to sales',
  },
]

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="mt-1 size-3.5 shrink-0 text-blue-600 dark:text-blue-400"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 8.5 3 3 6-7" />
    </svg>
  )
}

/**
 * Copy-and-own Tailwind component. Add application-specific state and event handlers where needed.
 */
export function AgentWorkspacePricing({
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
}: AgentWorkspacePricingProps) {
  const [period, setPeriod] = useState<Period>('yearly')

  const defaultContent = (
    <>
      <section id="pricing" className="scroll-mt-32 bg-white dark:bg-gray-950">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-balance text-gray-950 sm:text-4xl dark:text-white">
              Simple pricing that scales with your team
            </h2>
            <p className="mt-4 text-lg leading-8 text-gray-600 dark:text-gray-400">
              Start free. Upgrade when agents are opening pull requests every day.
            </p>
            <div className="mt-8 flex justify-center">
              <div className="max-w-full dark:hidden">
                <BillingToggle
                  value={period}
                  onValueChange={(value) => setPeriod(value as Period)}
                  options={billingOptions}
                />
              </div>
              <div className="hidden max-w-full dark:block">
                <BillingToggleDark
                  value={period}
                  onValueChange={(value) => setPeriod(value as Period)}
                  options={billingOptions}
                />
              </div>
            </div>
          </div>

          <div className="mx-auto mt-12 grid max-w-md gap-6 lg:max-w-none lg:grid-cols-3">
            {plans.map((plan) => (
              <article
                key={plan.name}
                className={`flex min-w-0 flex-col rounded-xl border bg-white p-6 sm:p-8 dark:bg-gray-900 ${
                  plan.featured
                    ? 'border-blue-600 shadow-lg ring-1 shadow-blue-600/10 ring-blue-600 dark:border-blue-500 dark:ring-blue-500'
                    : 'border-gray-200 dark:border-gray-800'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-lg font-semibold text-gray-950 dark:text-white">
                    {plan.name}
                  </h3>
                  {plan.featured ? (
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                      Most popular
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-400">
                  {plan.description}
                </p>
                <div className="mt-6 flex min-h-14 items-end">
                  {plan.prices ? (
                    <>
                      <div className="min-w-0 dark:hidden">
                        <BillingPrice {...plan.prices[period]} />
                      </div>
                      <div className="hidden min-w-0 dark:block">
                        <BillingPriceDark {...plan.prices[period]} />
                      </div>
                    </>
                  ) : (
                    <span className="flex flex-wrap items-end gap-x-2.5">
                      <span className="text-4xl leading-none font-semibold tracking-tight text-gray-950 dark:text-white">
                        Custom
                      </span>
                      <span className="pb-[.3em] text-sm text-gray-500 dark:text-gray-400">
                        {plan.priceNote}
                      </span>
                    </span>
                  )}
                </div>
                <ul className="mt-8 space-y-3 text-sm text-gray-700 dark:text-gray-300">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-3">
                      <CheckIcon />
                      {feature}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  <a
                    href="#pricing"
                    className={`inline-flex h-10 w-full items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                      plan.featured
                        ? 'bg-blue-600 text-white shadow-sm hover:bg-blue-500 dark:bg-blue-500 dark:hover:bg-blue-400'
                        : 'border border-gray-200 bg-white text-gray-950 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:hover:bg-gray-800'
                    }`}
                  >
                    {plan.cta}
                  </a>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
            Prices in USD. Taxes calculated at checkout.
          </p>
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
