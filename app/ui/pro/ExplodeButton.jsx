'use client'

// Presses the Explode button inside the hero's live example. The example is
// scaled down there, so its own button is too small to tap on a phone.
export default function ExplodeButton({ stage, children }) {
  const explode = () => {
    const frame = document.querySelector(`${stage} iframe`)
    frame?.contentDocument?.querySelector('[data-mosaic-explode]')?.click()
  }
  return (
    <button type="button" className="pro-hero-explode" onClick={explode}>
      {children}
    </button>
  )
}
