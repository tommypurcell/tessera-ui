'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'

// A Pro template shown whole: its example page fills the window under a slim
// bar that says what it is and where its code is. The page follows the site
// theme, light or dark.
export default function TemplateSite({ site }) {
  const [dark, setDark] = useState(null)

  useEffect(() => {
    const root = document.documentElement
    const update = () => setDark(root.classList.contains('dark'))
    update()
    const observer = new MutationObserver(update)
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  return (
    <main id="main-content" className="flex h-[calc(100dvh-4rem)] flex-col">
      <div className="flex items-center justify-between gap-4 border-b border-gray-200 bg-white px-4 py-2.5 text-sm">
        <p className="min-w-0 truncate text-gray-600">
          <Link href="/example-sites" className="text-gray-600 hover:text-gray-950">
            Example websites
          </Link>
          <span className="mx-2 text-gray-400">/</span>
          <span className="font-medium text-gray-950">{site.title}</span>
          <span className="ml-2 rounded-full border border-violet-600/60 px-1.5 text-[10.5px] leading-4 font-medium text-violet-600 dark:border-violet-400/60 dark:text-violet-400">
            Pro
          </span>
          <span className="ml-3 max-md:hidden">{site.category}, one Pro template.</span>
        </p>
        <Link href={site.component} className="inline-flex shrink-0 items-center gap-1 font-medium text-violet-600 hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300">
          Get the code
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
      {dark !== null && <iframe key={dark} src={dark ? site.example.dark : site.example.light} title={`${site.title}, live example`} className="w-full flex-1 border-0" />}
    </main>
  )
}
