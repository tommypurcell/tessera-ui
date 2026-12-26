import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { MDXRemote } from 'next-mdx-remote/rsc'

import { getDocs, getHeadings, headingId } from '../../src/lib/content'
import { absoluteUrl } from '../../src/lib/site'
import CopyPageButton from './CopyPageButton'
import DocsCode from './DocsCode'
import DocsSidebar from './DocsSidebar'
import OnThisPage from './OnThisPage'

function textOf(node) {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(textOf).join('')
  }
  return node?.props?.children ? textOf(node.props.children) : ''
}

function isInternal(href) {
  return href?.startsWith('/') && !/\.(md|txt|json)$/.test(href)
}

const linkClass = 'font-medium text-gray-950 underline decoration-gray-300 underline-offset-4 transition-colors hover:decoration-gray-950'

const mdxComponents = {
  h2: ({ children }) => (
    <h2 id={headingId(textOf(children))} className="mt-14 scroll-mt-24 text-2xl font-medium tracking-tight text-gray-950">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 id={headingId(textOf(children))} className="mt-9 scroll-mt-24 text-lg font-medium tracking-tight text-gray-950">
      {children}
    </h3>
  ),
  p: ({ children }) => <p className="mt-4 text-base leading-7 text-gray-600">{children}</p>,
  ul: ({ children }) => <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-7 text-gray-600 marker:text-gray-400">{children}</ul>,
  ol: ({ children }) => <ol className="mt-4 list-decimal space-y-2 pl-5 text-base leading-7 text-gray-600 marker:text-gray-400">{children}</ol>,
  strong: ({ children }) => <strong className="font-medium text-gray-950">{children}</strong>,
  a: ({ href, children }) =>
    isInternal(href) ? (
      <Link href={href} className={linkClass}>{children}</Link>
    ) : (
      <a href={href} className={linkClass}>{children}</a>
    ),
  code: ({ children }) => (
    <code className="rounded-md border border-gray-200 bg-gray-50 box-decoration-clone px-1.5 py-0.5 font-mono text-[0.8125rem] text-gray-900">{children}</code>
  ),
  pre: ({ children }) => (
    <DocsCode
      code={textOf(children).replace(/\n$/, '')}
      language={children?.props?.className?.replace('language-', '') ?? ''}
    />
  ),
}

// One docs page: sidebar, the Markdown body, and the "On this page" list.
export default function DocView({ doc }) {
  const docs = getDocs()
  const groups = [...new Set(docs.map(({ group }) => group))].map((title) => ({
    title,
    docs: docs.filter(({ group }) => group === title).map(({ href, title: label }) => ({ href, title: label })),
  }))
  // The agent map is its own page (app/docs/agents), listed after the AI agents guide.
  groups.find(({ title }) => title === 'Guides')?.docs.push({ href: '/docs/agents', title: 'Agent map' })
  const position = docs.findIndex(({ slug }) => slug === doc.slug)
  const previous = docs[position - 1]
  const next = docs[position + 1]
  const markdownHref = `${doc.href}/markdown.md`
  const tocItems = getHeadings(doc.content).map(({ id, label, depth }) => ({
    id,
    label,
    className: depth === 3 ? 'pl-3' : undefined,
  }))
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: doc.title,
    description: doc.description,
    url: absoluteUrl(doc.href),
    publisher: { '@type': 'Organization', name: 'Tessera UI', url: absoluteUrl('/') },
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <div className="flex w-full flex-col items-start lg:flex-row">
        <DocsSidebar groups={groups} />
        <main id="main-content" className="flex w-full min-w-0 flex-1 justify-center gap-12 px-4 py-10 xl:px-10">
          <article className="w-full max-w-3xl min-w-0">
            <p className="text-sm text-gray-500">{doc.group}</p>
            <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
              <h1 className="text-4xl font-medium tracking-tight text-gray-950 md:text-5xl">{doc.title}</h1>
              <CopyPageButton markdownHref={markdownHref} />
            </div>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-gray-600">{doc.description}</p>

            <div className="mt-2">
              <MDXRemote source={doc.content} components={mdxComponents} />
            </div>

            <nav aria-label="More docs" className="mt-16 grid grid-cols-1 gap-4 border-t border-gray-200 pt-8 sm:grid-cols-2">
              {previous ? (
                <Link href={previous.href} className="group rounded-2xl border border-gray-200 p-5 transition-colors hover:bg-gray-50">
                  <span className="flex items-center gap-1.5 text-sm text-gray-500">
                    <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
                    Previous
                  </span>
                  <span className="mt-1.5 block font-medium text-gray-950">{previous.title}</span>
                </Link>
              ) : (
                <span className="hidden sm:block" />
              )}
              {next && (
                <Link href={next.href} className="group rounded-2xl border border-gray-200 p-5 text-right transition-colors hover:bg-gray-50">
                  <span className="flex items-center justify-end gap-1.5 text-sm text-gray-500">
                    Next
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-1.5 block font-medium text-gray-950">{next.title}</span>
                </Link>
              )}
            </nav>
          </article>
          <OnThisPage items={tocItems} markdownHref={markdownHref} />
        </main>
      </div>
    </>
  )
}

export function docMetadata(doc) {
  return {
    title: doc.slug === 'introduction' ? 'Docs' : `${doc.title} · Docs`,
    description: doc.description,
    alternates: { canonical: doc.href },
  }
}

// The docs page as Markdown, for pasting into a coding agent.
export function docMarkdown(doc) {
  return new Response(`# ${doc.title}\n\n${doc.description}\n\n${doc.content.trim()}\n`, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  })
}
