import { notFound } from 'next/navigation'

import { SheetwiseClosingCta } from '../../../registry/components/marketing/rebuilt-sections/tsx/SheetwiseClosingCta'
import { SheetwiseHero } from '../../../registry/components/marketing/rebuilt-sections/tsx/SheetwiseHero'
import { SheetwisePricing } from '../../../registry/components/marketing/rebuilt-sections/tsx/SheetwisePricing'
import { SheetwiseTrustStrip } from '../../../registry/components/marketing/rebuilt-sections/tsx/SheetwiseTrustStrip'
import { SheetwiseWorkflow } from '../../../registry/components/marketing/rebuilt-sections/tsx/SheetwiseWorkflow'
// Pro TSX: real files when this build has Pro source, a placeholder otherwise (next.config.mjs).
import { FinanceWorkspace } from '@pro-workspaces/finance'
import { OpsDashboardWorkspace } from '@pro-workspaces/ops'
import { getExampleSite, getExampleSites } from '../../../src/data/example-sites'
import TemplateSite from '../TemplateSite'

export function generateStaticParams() {
  return getExampleSites().map((site) => ({ slug: site.slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const site = getExampleSite(slug)
  if (!site) {
    return {}
  }

  return {
    title: `${site.title} | Example Websites`,
    description: site.description,
  }
}

function SheetwiseSite() {
  return (
    <div className="site-example bg-white dark:bg-slate-950">
      <main id="main-content">
        <SheetwiseHero />
        <SheetwiseTrustStrip />
        <SheetwiseWorkflow />
        <SheetwisePricing />
        <SheetwiseClosingCta />
      </main>
    </div>
  )
}

function OpsConsoleSite() {
  return (
    <div className="site-example bg-white dark:bg-slate-950">
      <main id="main-content">
        <OpsDashboardWorkspace />
      </main>
    </div>
  )
}

function LedgerlineSite() {
  return (
    <div className="site-example bg-white dark:bg-slate-950">
      <main id="main-content">
        <FinanceWorkspace />
      </main>
    </div>
  )
}

export default async function ExampleSitePage({ params }) {
  const { slug } = await params
  const site = getExampleSite(slug)

  if (!site) {
    notFound()
  }

  if (site.example) {
    return <TemplateSite site={site} />
  }

  if (slug === 'sheetwise') {
    return <SheetwiseSite />
  }

  if (slug === 'ops-console') {
    return <OpsConsoleSite />
  }

  if (slug === 'ledgerline') {
    return <LedgerlineSite />
  }

  notFound()
}
