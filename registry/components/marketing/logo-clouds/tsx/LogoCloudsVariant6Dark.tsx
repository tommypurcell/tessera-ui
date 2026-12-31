import type { HTMLAttributes, ReactNode } from 'react'

export type TesseraComponentState = 'default' | 'loading' | 'empty' | 'error'

export type LogoCloudsVariant6DarkProps = Omit<HTMLAttributes<HTMLDivElement>, 'children'> & {
  /** Small centered line above the scrolling wordmarks. */
  caption?: string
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

/** Placeholder customers. Swap in real customer marks (monochrome, currentColor) when you have them. */
const wordmarks: { name: string; mark: ReactNode }[] = [
  {
    name: 'Customer 1',
    mark: (
      <>
        <path fillRule="evenodd" d="M12 2.5 21 20H3zm0 8-4 7h8z" />
      </>
    ),
  },
  {
    name: 'Customer 2',
    mark: (
      <>
        <path fillRule="evenodd" d="M4 20C4 10.6 10.6 4 20 4c0 9.4-6.6 16-16 16Zm2.2-1.2 12-12-.9-.9-12 12z" />
      </>
    ),
  },
  {
    name: 'Customer 3',
    mark: (
      <>
        <path fillRule="evenodd" d="M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm1.5 6.5v5h5v-5z" />
      </>
    ),
  },
  {
    name: 'Customer 4',
    mark: (
      <>
        <circle cx="12" cy="12" r="9.5" fillOpacity=".35" />
        <path d="M2.5 13.5c3 0 3-2.5 6.3-2.5s3.3 2.5 6.4 2.5 3-2.5 6.3-2.5V14a9.5 9.5 0 0 1-19 0Z" />
      </>
    ),
  },
  {
    name: 'Customer 5',
    mark: (
      <>
        <path fillRule="evenodd" d="M12 2 20.7 7v10L12 22l-8.7-5V7zm0 5.5L7.6 10v5l4.4 2.5 4.4-2.5v-5z" />
      </>
    ),
  },
  {
    name: 'Customer 6',
    mark: (
      <>
        <path d="M4 21V11a8 8 0 0 1 16 0v10h-5v-9a3 3 0 0 0-6 0v9z" />
      </>
    ),
  },
  {
    name: 'Customer 7',
    mark: (
      <>
        <circle cx="16.5" cy="7" r="3.5" fillOpacity=".45" />
        <path d="M1.5 20c3.5-6.5 6.6-9.5 10.5-9.5s7 3 10.5 9.5z" />
      </>
    ),
  },
  {
    name: 'Customer 8',
    mark: (
      <>
        <path d="M12 2 22 12 12 22 2 12z" fillOpacity=".35" />
        <path d="M12 6.5 17.5 12 12 17.5 6.5 12z" />
      </>
    ),
  },
]

const marqueeKeyframes = '@keyframes logo-marquee { to { transform: translateX(-50%); } }'

/**
 * Copy-and-own Tailwind component. The wordmark row is rendered twice and slides -50% on a loop,
 * pauses on hover, and becomes a static centered row when reduced motion is requested.
 */
export function LogoCloudsVariant6Dark({
  caption = 'Customer logos go here',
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
}: LogoCloudsVariant6DarkProps) {
  const defaultContent = (
    <>
      <section className="py-14 sm:py-16" aria-label={caption}>
        <style>{marqueeKeyframes}</style>
        <p className="px-4 text-center text-sm font-medium text-gray-500">{caption}</p>
        <div className="group mt-8 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)] motion-reduce:[mask-image:none]">
          <div className="flex w-max animate-[logo-marquee_40s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none">
            <ul className="flex shrink-0 items-center gap-x-16 pr-16 motion-safe:sm:gap-x-30 motion-safe:sm:pr-30 motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-x-12 motion-reduce:gap-y-6 motion-reduce:px-6">
              {wordmarks.map(({ name, mark }) => (
                <li key={name} className="flex items-center gap-2 sm:gap-2.5 text-gray-400">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-5 shrink-0 sm:size-6">
                    {mark}
                  </svg>
                  <span className="text-lg font-semibold tracking-tight whitespace-nowrap sm:text-xl">{name}</span>
                </li>
              ))}
            </ul>
            <ul className="flex shrink-0 items-center gap-x-16 pr-16 motion-safe:sm:gap-x-30 motion-safe:sm:pr-30 motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-x-12 motion-reduce:gap-y-6 motion-reduce:px-6 motion-reduce:hidden" aria-hidden="true">
              {wordmarks.map(({ name, mark }) => (
                <li key={name} className="flex items-center gap-2 sm:gap-2.5 text-gray-400">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-5 shrink-0 sm:size-6">
                    {mark}
                  </svg>
                  <span className="text-lg font-semibold tracking-tight whitespace-nowrap sm:text-xl">{name}</span>
                </li>
              ))}
            </ul>
          </div>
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
