'use client'

import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'

function applyTheme(isDark) {
  document.documentElement.classList.toggle('dark', isDark)
  document.documentElement.style.colorScheme = isDark ? 'dark' : 'light'
  window.localStorage.setItem('tessera-ui-theme', isDark ? 'dark' : 'light')
}

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'))
  }, [])

  function toggleTheme() {
    const nextTheme = !isDark
    setIsDark(nextTheme)

    // The new theme rises up from the bottom of the screen. Browsers without
    // view transitions (or with reduced motion) just switch instantly.
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || reduceMotion) {
      applyTheme(nextTheme)
      return
    }
    document.documentElement.dataset.themeMotion = 'rise'
    const transition = document.startViewTransition(() => applyTheme(nextTheme))
    transition.finished.finally(() => delete document.documentElement.dataset.themeMotion)
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className="inline-flex size-9 items-center justify-center rounded-md border border-gray-200 bg-white text-gray-600 transition-colors hover:bg-gray-50 hover:text-gray-950"
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  )
}
