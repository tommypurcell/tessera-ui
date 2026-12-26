import BaseHero from './BaseHero'

export const LAST_UPDATED_LABEL = 'December 26, 2026'
export const SUPPORT_EMAIL = 'tommypurcelljr@gmail.com'
export const ISSUES_URL = 'https://github.com/tommypurcell/tessera-ui/issues'

const LINK_CLASS_NAME = 'font-medium text-gray-950 underline underline-offset-2 hover:text-gray-600'

// Shared shell for the legal and support pages: hero, last-updated line, readable column.
export default function LegalPage({ title, description, children }) {
  return (
    <>
      <BaseHero title={title} description={description} />
      <main id="main-content" className="mx-auto w-full max-w-3xl px-4 py-10">
        <p className="text-sm text-gray-500">Last updated: {LAST_UPDATED_LABEL}</p>
        <div className="mt-8 space-y-10">{children}</div>
      </main>
    </>
  )
}

export function LegalSection({ heading, children }) {
  return (
    <section>
      <h2 className="text-xl font-medium tracking-tight text-gray-950">{heading}</h2>
      <div className="mt-3 space-y-3 text-base leading-7 text-gray-700">{children}</div>
    </section>
  )
}

export function LegalList({ items }) {
  return (
    <ul className="list-disc space-y-2 pl-5">
      {items.map((listItem) => (
        <li key={listItem}>{listItem}</li>
      ))}
    </ul>
  )
}

export function SupportEmailLink() {
  return (
    <a href={`mailto:${SUPPORT_EMAIL}`} className={LINK_CLASS_NAME}>
      {SUPPORT_EMAIL}
    </a>
  )
}

export function LegalLink({ href, children }) {
  return (
    <a href={href} className={LINK_CLASS_NAME}>
      {children}
    </a>
  )
}
