'use client'

// Presses the Explode button inside the homepage hero's live example. The example is
// scaled down there, so its own button is too small to tap on a phone.
export default function ExplodeButton({ stage, className, children }) {
  const explode = () => {
    const frame = document.querySelector(`${stage} iframe`)
    frame?.contentDocument?.querySelector('[data-mosaic-explode]')?.click()
  }
  return (
    <button type="button" className={className} onClick={explode}>
      {children}
    </button>
  )
}
