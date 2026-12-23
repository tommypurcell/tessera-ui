import Link from 'next/link'
import { Fragment } from 'react'

import CopyCommand from '../CopyCommand'

// Shared hero copy for the prototypes: eyebrow, headline, subhead, one
// primary CTA and the install pill. Words of the headline rise in once
// (.hero-word, see heroes.css); the copy itself never moves after that.
const defaultLines = ['Components your', 'coding agent', 'knows when to use']

export default function HeroCopy({
  total,
  lines = defaultLines,
  // Optional per-line classes, e.g. to join lines on wide screens.
  lineClassNames = [],
  align = 'left',
  headlineClassName = '',
  subClassName = '',
  footClassName = '',
  actionsClassName = '',
  className = '',
}) {
  let wordIndex = 0
  const centered = align === 'center'
  return (
    <div className={`${centered ? 'text-center' : ''} ${className}`}>
      <p className="hero-rise text-sm text-gray-500" style={{ '--rise-delay': '0ms' }}>
        Free and open source · MIT
      </p>
      <h1
        className={`mt-4 font-medium tracking-[-0.045em] text-balance text-gray-950 ${headlineClassName}`}
        aria-label={lines.join(' ')}
      >
        {lines.map((line, lineIndex) => (
          <span key={line} aria-hidden="true" className={lineClassNames[lineIndex] ?? 'block'}>
            {line.split(' ').map((word, index, words) => (
              <Fragment key={word}>
                <span className="hero-word" style={{ '--word-index': wordIndex++ }}>
                  {word}
                </span>
                {index < words.length - 1 ? ' ' : null}
              </Fragment>
            ))}
          </span>
        ))}
      </h1>
      <div className={footClassName}>
        <p
          className={`hero-rise mt-5 text-base leading-7 text-gray-600 lg:text-[17px] ${centered ? 'mx-auto' : ''} max-w-[30rem] ${subClassName}`}
          style={{ '--rise-delay': '260ms' }}
        >
          {total} Tailwind CSS components, each with when-to-use rules your agent reads before it
          picks one.
        </p>
        <div
          className={`hero-rise mt-8 flex flex-col gap-3 sm:flex-row sm:items-center ${centered ? 'sm:justify-center' : ''} ${actionsClassName}`}
          style={{ '--rise-delay': '340ms' }}
        >
          <Link
            href="/components"
            className="hero-cta inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#2563eb] px-5 text-sm font-medium whitespace-nowrap text-white shadow-sm transition-[background-color,transform] duration-150 hover:bg-[#1d4ed8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] active:scale-[0.98]"
          >
            Explore components
          </Link>
          <CopyCommand command="npx tessera-ui@latest init" className="text-left max-sm:w-full" />
        </div>
      </div>
    </div>
  )
}
