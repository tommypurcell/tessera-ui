import { agentTile } from '../../src/lib/hero-prototypes'
import { getHomeData } from '../../src/lib/home'
import AgentHero from '../ui/heroes/AgentHero'
import HomeSections from '../ui/HomeSections'
import '../ui/heroes/heroes.css'

export const metadata = { title: 'Hero prototype B: Agent builds it', robots: { index: false } }

export default function HeroB() {
  const { total, tabs, card } = getHomeData()
  return (
    <main id="main-content">
      <AgentHero total={total} tile={card(agentTile.path, agentTile.lw)} />
      <HomeSections tabs={tabs} />
    </main>
  )
}
