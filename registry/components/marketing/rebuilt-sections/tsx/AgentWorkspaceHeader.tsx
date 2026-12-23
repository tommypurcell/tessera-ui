'use client'

import { useState, type HTMLAttributes, type ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type AgentWorkspaceHeaderProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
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

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-500'

const links = [
  { label: 'Product', href: '#product' },
  { label: 'Workflow', href: '#workflow' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Docs', href: '/example-sites/docs-site/' },
]

/**
 * Copy-and-own Tailwind component. Sticky site header for the Agent Workspace landing page:
 * brand, anchor navigation, sign-in and one primary action, with a disclosure menu below 768px.
 * The header sits at top-16 so it docks under a 64px host header; use top-0 on a standalone page.
 */
export function AgentWorkspaceHeader({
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
}: AgentWorkspaceHeaderProps) {
  const [open, setOpen] = useState(false)

  const defaultContent = (
    <>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-4 sm:px-6 lg:px-8">
        <a href="#product" className={`flex items-center gap-2.5 rounded-md ${focusRing}`}>
          <span className="grid size-7 place-items-center rounded-lg bg-blue-600 text-white dark:bg-blue-500">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="currentColor">
              <path d="M3 3h4v4H3zM9 3h4v4H9zM3 9h4v4H3z" opacity=".55" />
              <path d="M9 9h4v4H9z" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-gray-950 dark:text-white">
            Agent Workspace
          </span>
        </a>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className={`rounded-md px-3 py-2 text-sm text-gray-600 transition-colors hover:text-gray-950 dark:text-gray-400 dark:hover:text-white ${focusRing}`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <a
            href="#pricing"
            className={`hidden rounded-md px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:text-gray-950 sm:inline-flex dark:text-gray-300 dark:hover:text-white ${focusRing}`}
          >
            Sign in
          </a>
          <a
            href="#pricing"
            className={`inline-flex h-9 items-center rounded-lg bg-blue-600 px-3.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-500 dark:bg-blue-500 dark:hover:bg-blue-400 ${focusRing}`}
          >
            Start free
          </a>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="agent-workspace-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
            className={`grid size-9 cursor-pointer place-items-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-gray-950 md:hidden dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white ${focusRing}`}
          >
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.75"
              stroke="currentColor"
              className="size-5"
            >
              {open ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 6.75h16.5M3.75 12h16.5M3.75 17.25h16.5"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {open ? (
        <nav
          id="agent-workspace-menu"
          aria-label="Main"
          className="border-t border-gray-200 px-4 py-3 md:hidden dark:border-gray-800"
        >
          <ul className="space-y-1">
            {links.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={`block rounded-lg px-3 py-2.5 text-base text-gray-700 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white ${focusRing}`}
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <a
                href="#pricing"
                onClick={() => setOpen(false)}
                className={`block rounded-lg px-3 py-2.5 text-base text-gray-700 hover:bg-gray-100 hover:text-gray-950 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white ${focusRing}`}
              >
                Sign in
              </a>
            </li>
          </ul>
        </nav>
      ) : null}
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
    <header
      className={`sticky top-16 z-30 border-b border-gray-200 bg-white/85 backdrop-blur-md dark:border-gray-800 dark:bg-gray-950/85 ${className ?? ''}`}
      aria-busy={state === 'loading' || undefined}
      {...props}
    >
      {before}
      {content}
      {after}
    </header>
  )
}
