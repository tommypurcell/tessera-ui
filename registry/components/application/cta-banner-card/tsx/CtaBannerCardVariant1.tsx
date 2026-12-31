import type { HTMLAttributes } from 'react'

export type CtaBannerCardVariant1Props = HTMLAttributes<HTMLElement>

export function CtaBannerCardVariant1(props: CtaBannerCardVariant1Props) {
  return (
    <div className="rounded-2xl bg-gray-900 p-8 text-center">
      <h2 className="text-2xl font-bold text-white">Upgrade to Pro</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-gray-300">
        Unlock unlimited projects, advanced analytics, and priority support for your whole team.
      </p>

      <div className="mt-6 flex items-center justify-center gap-3">
        <button type="button" className="rounded-md bg-white px-4 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-100">
          Upgrade now
        </button>
        <button type="button" className="rounded-md px-4 py-2.5 text-sm font-medium text-white hover:bg-white/10">
          Learn more
        </button>
      </div>
    </div>
  )
}
