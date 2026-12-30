'use client'

import Link from 'next/link'
import { Check, Copy, FileText, Github, Menu, MoreVertical, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { trackCopy } from '../../src/lib/track'
import ThemeToggle from './ThemeToggle'
import Keycap from './Keycap'

const aliases = { pie: ['chart', 'donut'], graph: ['chart'], modal: ['dialog'] }
// Dropdown entries: one-line descriptions, 48 characters at most.
const componentCategories = [
  ['Product UI', '/components/application', 'Dashboards, forms, tables and app controls.'],
  ['Marketing', '/components/marketing', 'Heroes, pricing, CTAs and landing sections.'],
  ['Building Blocks', '/components/building-blocks', 'Small primitives for consistent product UI.'],
  ['Templates', '/components/templates', 'Full-page layouts for apps and marketing.'],
  ['Neobrutalism', '/components/neobrutalism', 'Bold, high-contrast style-pack components.'],
  ['SwiftUI', '/ios', 'Animations and screens on an iPhone.'],
  ['Example websites', '/example-sites', 'Whole sites built from Tessera parts.'],
]

const resourceLinks = [
  ['SwiftUI', '/ios'],
  ['Docs', '/docs'],
  ['Example Websites', '/example-sites'],
  ['Tools', '/tools'],
  ['Pricing', '/pricing'],
  ['Blog', '/blog'],
]

// Search groups, in display order, and how many results each shows.
const searchGroups = [
  { kind: 'component', label: 'Components', limit: 6 },
  { kind: 'swiftui', label: 'SwiftUI', limit: 4 },
  { kind: 'page', label: 'Pages', limit: 4 },
]

function getResults(items, query) {
  const normalized = query.trim().toLowerCase()
  let ranked = items
  if (normalized) {
    const tokens = [normalized, ...(aliases[normalized] ?? [])]
    ranked = items
      .map((item) => {
        const haystack = `${item.title} ${item.description} ${(item.terms ?? []).join(' ')}`.toLowerCase()
        const score = tokens.reduce((value, token) => value + (item.title.toLowerCase().startsWith(token) ? 4 : haystack.includes(token) ? 1 : 0), 0)
        return { item, score }
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
      .map(({ item }) => item)
  }
  // With no query, a few of each kind as suggestions.
  return searchGroups
    .map((group) => ({ ...group, items: ranked.filter((item) => item.kind === group.kind).slice(0, normalized ? group.limit : 3) }))
    .filter((group) => group.items.length > 0)
}

// 56x36 preview beside a search result; a plain tile when there is no image.
function ResultThumb({ item }) {
  const box = 'h-9 w-14 shrink-0 overflow-hidden rounded-md border border-gray-200 bg-gray-100'
  if (!item.thumb) {
    return (
      <span className={`${box} flex items-center justify-center text-gray-400`} aria-hidden="true">
        <FileText className="size-4" />
      </span>
    )
  }
  const fit = item.kind === 'swiftui' ? 'object-cover object-top' : 'object-cover object-left-top'
  return (
    <span className={box} aria-hidden="true">
      <img src={item.thumb} alt="" loading="lazy" className={`size-full ${fit} ${item.thumbDark ? 'dark:hidden' : ''}`} />
      {item.thumbDark && <img src={item.thumbDark} alt="" loading="lazy" className={`hidden size-full ${fit} dark:block`} />}
    </span>
  )
}

export default function SiteHeader() {
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [skillCopied, setSkillCopied] = useState(false)
  const [query, setQuery] = useState('')
  const dialog = useRef(null)
  const input = useRef(null)
  const router = useRouter()
  // The index loads the first time search opens (see app/search-index.json).
  const [searchItems, setSearchItems] = useState(null)
  const groups = useMemo(() => getResults(searchItems ?? [], query), [searchItems, query])
  const results = groups.flatMap((group) => group.items)

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (!open || searchItems) {
      return
    }
    fetch('/search-index.json')
      .then((response) => response.json())
      .then(setSearchItems)
      .catch(() => setSearchItems([]))
  }, [open, searchItems])

  useEffect(() => {
    if (open) {
      dialog.current?.showModal()
      window.setTimeout(() => input.current?.focus(), 0)
    } else if (dialog.current?.open) {
      dialog.current.close()
    }
  }, [open])

  function search(event) {
    event.preventDefault()
    if (results[0]) {
      setOpen(false)
      router.push(results[0].href)
    }
  }

  async function copySkill() {
    try {
      const response = await fetch('/SKILL.md')
      if (!response.ok) {
        throw new Error('Could not load SKILL.md')
      }
      const skillText = await response.text()
      // The clipboard API exists only on secure pages (https, localhost) and
      // can refuse after the fetch; fall back to a hidden textarea copy.
      try {
        await navigator.clipboard.writeText(skillText)
      } catch {
        const fallbackTextarea = document.createElement('textarea')
        fallbackTextarea.value = skillText
        fallbackTextarea.setAttribute('readonly', '')
        fallbackTextarea.style.position = 'fixed'
        fallbackTextarea.style.opacity = '0'
        document.body.appendChild(fallbackTextarea)
        fallbackTextarea.select()
        const hasCopiedWithFallback = document.execCommand('copy')
        fallbackTextarea.remove()
        if (!hasCopiedWithFallback) {
          throw new Error('Could not copy SKILL.md')
        }
      }
      trackCopy('skill', 'none')
      setSkillCopied(true)
      window.setTimeout(() => setSkillCopied(false), 1600)
    } catch {
      setSkillCopied(false)
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/90 backdrop-blur">
      <div className="relative mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-6">
        <div className="flex min-w-max flex-1 basis-0">
        <Link href="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap text-lg font-semibold tracking-tight transition-opacity hover:opacity-80">
          <img src="/logo-mark.svg" alt="" width="28" height="28" className="size-7" />
          Tessera UI
        </Link>
        </div>
        <nav className="hidden items-center gap-0.5 rounded-xl border border-gray-200 bg-gray-100 p-1 shrink-0 lg:flex" aria-label="Primary navigation">
          <div className="group relative">
            <button
              type="button"
              className="inline-flex items-center whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-white hover:text-gray-950 dark:hover:bg-white/10"
              aria-haspopup="true"
            >
              Components
            </button>
            <div className="invisible absolute top-full left-0 z-50 pt-3 opacity-0 transition duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
              <div className="w-[min(92vw,20rem)] rounded-2xl border border-gray-200 bg-white p-2 shadow-2xl shadow-gray-950/10">
                <ul className="space-y-0.5">
                  {componentCategories.map(([label, href, description]) => (
                    <li key={href}>
                      <Link
                        href={href}
                        className="block rounded-lg px-3 py-2 transition hover:bg-gray-50"
                      >
                        <span className="block text-sm font-medium text-gray-900">{label}</span>
                        <span className="mt-0.5 block truncate text-[13px] leading-5 text-gray-500">{description}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          {resourceLinks.map(([label, href]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-white hover:text-gray-950 dark:hover:bg-white/10">
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex flex-1 basis-0 items-center justify-end gap-2">
          <div className="hidden h-10 items-center overflow-hidden rounded-full border border-gray-300 bg-white text-gray-700 shadow-sm transition hover:border-gray-400 hover:bg-gray-50 sm:flex">
            <button
              type="button"
              onClick={copySkill}
              aria-label="Copy SKILL.md"
              className="inline-flex h-full items-center gap-2 px-4 text-sm font-semibold"
            >
              {skillCopied ? (
                <Check className="size-[1.125rem] text-green-700" aria-hidden="true" />
              ) : (
                <Copy className="size-[1.125rem]" aria-hidden="true" />
              )}
              <span aria-live="polite">{skillCopied ? 'Copied' : 'SKILL.md'}</span>
            </button>
            <span className="h-6 w-px bg-gray-200" aria-hidden="true" />
            <a
              href="/SKILL.md"
              target="_blank"
              rel="noreferrer"
              aria-label="Open SKILL.md"
              className="inline-flex h-full items-center px-3 hover:bg-gray-100"
            >
              <MoreVertical className="size-[1.125rem]" aria-hidden="true" />
            </a>
          </div>
          <a
            href="https://github.com/tommypurcell/tessera-ui"
            target="_blank"
            rel="noreferrer"
            aria-label="Tessera UI on GitHub"
            className="inline-flex size-9 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-950"
          >
            <Github className="size-4" aria-hidden="true" />
          </a>
          <ThemeToggle />
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 max-[419px]:size-9 max-[419px]:p-0" aria-label="Open search">
            <Search className="size-4" /> <span className="max-[419px]:hidden">Search</span><span className="hidden items-center gap-1 sm:inline-flex lg:hidden xl:inline-flex"><Keycap>⌘</Keycap><Keycap>K</Keycap></span>
          </button>
          <button type="button" onClick={() => setMenuOpen(!menuOpen)} className="rounded-md p-2 lg:hidden" aria-expanded={menuOpen} aria-label="Toggle navigation"><Menu className="size-5" /></button>
        </div>
      </div>
      {menuOpen && (
        <nav className="border-t border-gray-200 bg-white px-4 py-4 lg:hidden" aria-label="Mobile navigation">
          <div className="mx-auto max-w-7xl space-y-5">
            <section>
              <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-gray-500">Components</h2>
              <ul className="mt-3 space-y-2">
                {componentCategories.map(([label, href, description]) => (
                  <li key={href}>
                    <Link
                      onClick={() => setMenuOpen(false)}
                      href={href}
                      className="block rounded-lg border border-gray-100 px-3 py-3"
                    >
                      <span className="block text-sm font-medium text-gray-900">{label}</span>
                      <span className="mt-1 block text-sm leading-5 text-gray-600">{description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-gray-500">Resources</h2>
              <div className="mt-3 flex flex-wrap gap-3">
                {resourceLinks.map(([label, href]) => (
                  <Link
                    onClick={() => setMenuOpen(false)}
                    key={href}
                    href={href}
                    className="rounded-md border border-gray-200 px-3 py-2 text-sm text-gray-700"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </nav>
      )}
      <dialog ref={dialog} data-search-dialog onClose={() => setOpen(false)} className="fixed inset-x-0 top-[12svh] mx-auto mt-0 w-[min(92vw,40rem)] rounded-xl border border-gray-200 bg-white p-0 text-gray-950 shadow-2xl backdrop:bg-gray-950/40 backdrop:backdrop-blur-[2px]">
        <form method="dialog" className="border-b border-gray-200">
          <div className="flex items-center gap-3 px-4 py-3.5">
            <Search className="size-5 shrink-0 text-gray-500" aria-hidden="true" />
            <input
              ref={input}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  search(event)
                }
              }}
              placeholder="Search components, SwiftUI and pages"
              aria-label="Search"
              className="w-full border-0 bg-transparent p-0 text-base outline-none ring-0 placeholder:text-gray-400 focus:ring-0"
            />
            <button type="button" aria-label="Close search" onClick={() => setOpen(false)} className="rounded-md p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-950">
              <X className="size-5" />
            </button>
          </div>
        </form>
        <form onSubmit={search} className="max-h-[min(60svh,32rem)] overflow-y-auto p-2">
          {searchItems === null ? (
            <p className="px-3 py-6 text-sm text-gray-500">Loading…</p>
          ) : groups.length > 0 ? (
            groups.map((group) => (
              <section key={group.kind} aria-label={group.label} className="pb-1">
                <h2 className="px-3 pt-2 pb-1.5 text-xs font-medium text-gray-500">{group.label}</h2>
                <ul>
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false)
                          router.push(item.href)
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-gray-100 focus-visible:bg-gray-100 focus-visible:outline-none"
                      >
                        <ResultThumb item={item} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-gray-950">{item.title}</span>
                          <span className="mt-0.5 block truncate text-[13px] text-gray-500">{item.description}</span>
                        </span>
                        <span className="shrink-0 text-xs text-gray-500 ">{item.type}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          ) : (
            <p className="px-3 py-6 text-sm text-gray-600">Nothing matches “{query}”.</p>
          )}
        </form>
      </dialog>
    </header>
  )
}
