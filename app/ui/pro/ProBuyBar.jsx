'use client'

import { useEffect, useState } from 'react'

import BuyLink from './BuyLink'

// A slim bar pinned to the bottom of /pro with the price and the buy button.
// It shows once the hero's own button has scrolled away and hides while the
// plans are on screen, so there is never more than one buy button in view.
export default function ProBuyBar({ summary }) {
  const [pastHero, setPastHero] = useState(false)
  const [plansVisible, setPlansVisible] = useState(false)

  useEffect(() => {
    const hero = document.getElementById('pro-hero-actions')
    const plans = document.getElementById('plans')
    const heroObserver = new IntersectionObserver(([entry]) => setPastHero(!entry.isIntersecting && entry.boundingClientRect.top < 0))
    const plansObserver = new IntersectionObserver(([entry]) => setPlansVisible(entry.isIntersecting))
    if (hero) {
      heroObserver.observe(hero)
    }
    if (plans) {
      plansObserver.observe(plans)
    }
    return () => {
      heroObserver.disconnect()
      plansObserver.disconnect()
    }
  }, [])

  const shown = pastHero && !plansVisible
  return (
    <div className="pro-buybar" data-shown={shown} inert={!shown}>
      <div className="pro-buybar-inner">
        <p className="pro-buybar-copy">
          <span className="pro-buybar-name">Tessera UI Pro</span>
          <span className="pro-buybar-summary">{summary}</span>
        </p>
        <BuyLink from="bar" short />
      </div>
    </div>
  )
}
