import Link from 'next/link'
import { ArrowUpRight, ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react'
import { notFound } from 'next/navigation'

import IosCard from '../../ui/IosCard'
import IosCode from '../../ui/IosCode'
import IosPhone from '../../ui/IosPhone'
import ProCodeLock from '../../ui/ProCodeLock'
import { getIosPiece, getIosPieces, getIosSources, hasIosSource, iosTypeLabels } from '../../../src/lib/ios-registry'
import { proSourceLocked } from '../../../src/lib/pricing'
import CopyCommand from '../../ui/CopyCommand'

export const dynamicParams = false

export function generateStaticParams() {
  return getIosPieces().map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const piece = getIosPiece(slug)
  if (!piece) {
    return {}
  }
  return {
    title: `SwiftUI ${piece.title}`,
    description: piece.description,
    alternates: { canonical: `/ios/${slug}` },
  }
}

function Section({ id, title, children }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-sm font-medium text-gray-950">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function Bullets({ items, Icon }) {
  return (
    <ul className="space-y-2.5">
      {items.map((text) => (
        <li key={text} className="flex gap-3 text-[15px] leading-6 text-gray-600">
          <Icon className="mt-[5px] size-3.5 shrink-0 text-gray-400" strokeWidth={2} aria-hidden="true" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  )
}

export default async function IosPiecePage({ params }) {
  const { slug } = await params
  const piece = getIosPiece(slug)
  if (!piece) {
    notFound()
  }
  const pieces = getIosPieces()
  const position = pieces.findIndex((item) => item.slug === slug)
  const previous = pieces[position - 1]
  const next = pieces[position + 1]
  // Once Pro is on sale a Pro piece's Swift stays off the page (see proSourceLocked).
  // Also when this checkout has no copy of the Swift (it lives in the private repo).
  const isProLocked = piece.tier === 'pro' && (proSourceLocked || !hasIosSource(piece))
  const sources = isProLocked ? [] : getIosSources(piece)
  const related = piece.related.map((relatedSlug) => pieces.find((item) => item.slug === relatedSlug)).filter(Boolean)
  const req = piece.requirements
  // From the registry metadata, so the facts stay right when the code is withheld.
  const pasteFiles = piece.files
    .filter(({ role }) => role !== 'demo')
    .map((file) => ({ ...file, filename: file.path.split('/').pop() }))

  const facts = [
    ['Type', iosTypeLabels[piece.type]],
    ['iOS', `${req.minIOS}+`],
    ['Frameworks', req.frameworks.join(', ')],
    ['Packages', req.packages.length ? req.packages.join(', ') : 'None'],
    ['Assets', req.assets.length ? req.assets.join('; ') : 'None'],
    ['Files', `${pasteFiles.map(({ filename }) => filename).join(', ')} · ${pasteFiles.reduce((sum, { lines }) => sum + lines, 0)} lines`],
  ]

  return (
    <main id="main-content" className="mx-auto w-full max-w-6xl px-4 py-10 xl:px-8">
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm text-gray-500">
          <Link href="/ios" className="hover:text-gray-950">iOS</Link>
          <ChevronRight className="size-3.5 shrink-0" />
          <span className="truncate text-gray-950">{piece.title}</span>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden text-sm text-gray-500 sm:inline">
            {position + 1} of {pieces.length}
          </span>
          {[
            { item: previous, label: 'Previous', Icon: ChevronLeft },
            { item: next, label: 'Next', Icon: ChevronRight },
          ].map(({ item, label, Icon }) =>
            item ? (
              <Link
                key={label}
                href={`/ios/${item.slug}`}
                aria-label={`${label}: ${item.title}`}
                className="inline-flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-950"
              >
                <Icon className="size-4" />
              </Link>
            ) : (
              <span key={label} aria-hidden="true" className="inline-flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-300 dark:text-gray-700">
                <Icon className="size-4" />
              </span>
            ),
          )}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-center justify-center rounded-[24px] bg-[#f5f5f7] py-10 sm:py-12 dark:bg-[#111113]">
            <IosPhone
              piece={piece}
              eager
              full
              className="h-[min(560px,68vh)] min-h-[420px] drop-shadow-[0_16px_28px_rgba(0,0,0,0.14)] dark:drop-shadow-[0_16px_28px_rgba(0,0,0,0.55)]"
            />
          </div>
          <p className="mt-3 text-center text-xs text-gray-500">
            {piece.preview.device ?? 'Recorded in the iOS Simulator, iPhone 17 Pro'} · {piece.preview.durationSeconds}s loop
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-sm text-gray-500">
            {iosTypeLabels[piece.type]} · SwiftUI · iOS {req.minIOS}+
          </p>
          <h1 className="mt-2 text-4xl font-medium tracking-tight text-balance text-gray-950 md:text-5xl">{piece.title}</h1>
          <p className="mt-4 text-lg leading-8 text-gray-600">{piece.description}</p>

          <div className="mt-10 space-y-10">
            <Section id="when-to-use" title="Use when">
              <Bullets items={piece.useWhen} Icon={Plus} />
            </Section>
            <Section id="when-not-to-use" title="Avoid when">
              <Bullets items={piece.avoidWhen} Icon={Minus} />
            </Section>

            <Section id="details" title="Details">
              <dl className="divide-y divide-gray-200 border-y border-gray-200">
                {facts.map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 py-2.5 text-sm">
                    <dt className="text-gray-500">{label}</dt>
                    <dd className="text-gray-950">{value}</dd>
                  </div>
                ))}
                <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 py-2.5 text-sm">
                  <dt className="text-gray-500">Key APIs</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {req.apis.map((api) => (
                      <code key={api} className="rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-[12.5px] text-gray-700">
                        {api}
                      </code>
                    ))}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-xs leading-5 text-gray-500">
                iOS {req.minIOS}: {req.minIOSSource}. The original project targets iOS {req.projectTarget}.
              </p>
            </Section>

            <Section id="installation" title="Install">
              <ol className="space-y-2.5">
                {piece.install.paste.map((step, index) => (
                  <li key={step} className="flex gap-3 text-[15px] leading-6 text-gray-600">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-700 tabular-nums">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              {piece.install.cli.status === 'available' ? (
                <CopyCommand command={piece.install.cli.command} className="mt-4" />
              ) : (
                <div className="mt-4 flex max-w-full items-center gap-3 rounded-xl border border-dashed border-gray-300 py-2.5 pr-3 pl-4 font-mono text-sm text-gray-500">
                  <span className="select-none">$</span>
                  <code className="min-w-0 truncate">{piece.install.cli.command}</code>
                  <span className="ml-auto shrink-0 rounded-full bg-gray-100 px-2 py-0.5 font-sans text-xs font-medium text-gray-600">
                    Coming
                  </span>
                </div>
              )}
            </Section>
          </div>
        </div>
      </div>

      <section id="code" className="mt-16 scroll-mt-24">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-2xl font-medium tracking-tight text-gray-950">Code</h2>
          {piece.source.post && (
            <a href={piece.source.post} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-950">
              Original post <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
            </a>
          )}
        </div>
        <p className="mt-2 max-w-3xl text-[15px] leading-6 text-gray-600">{piece.integration.note}</p>
        <div className="mt-5">
          {isProLocked ? (
            <ProCodeLock component={`ios/${piece.slug}`} title={piece.title} repositoryPath={`registry/ios/${piece.slug}`} />
          ) : (
            <IosCode files={sources} />
          )}
        </div>
        <p className="mt-3 text-xs text-gray-500">
          From {piece.source.repo}/{piece.source.path} · {piece.source.license} license
        </p>
      </section>

      <section id="accessibility" className="mt-14 max-w-3xl scroll-mt-24">
        <h2 className="text-2xl font-medium tracking-tight text-gray-950">Accessibility</h2>
        <div className="mt-4">
          <Bullets items={piece.accessibility} Icon={Minus} />
        </div>
      </section>

      {related.length > 0 && (
        <section id="related" className="mt-16 border-t border-gray-200 pt-10">
          <h2 className="text-2xl font-medium tracking-tight text-gray-950">Related</h2>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {related.map((item) => (
              <IosCard key={item.slug} piece={item} typeLabel={iosTypeLabels[item.type]} />
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
