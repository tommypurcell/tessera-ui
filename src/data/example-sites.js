export const exampleSites = [
  {
    slug: 'sheetwise',
    title: 'Sheetwise',
    summary: 'A landing page for a fictional spreadsheet product built for finance teams.',
    description:
      'Sheetwise is a fictional spreadsheet SaaS for finance teams: live formulas, shared models, version history, and imports straight from the bank. The page keeps the five-section rhythm of the Tessera rebuilt marketing sections (hero with a spreadsheet mock, customer wordmarks, a three-step workflow, pricing, and a closing call to action).',
    category: 'Spreadsheet SaaS landing page',
    componentsUsed: [
      'rebuilt-sections-sheetwise-hero',
      'rebuilt-sections-sheetwise-trust-strip',
      'rebuilt-sections-sheetwise-workflow',
      'rebuilt-sections-sheetwise-pricing',
      'rebuilt-sections-sheetwise-closing-cta',
    ],
    route: '/example-sites/sheetwise',
    stack: 'Next.js + Tailwind · 5 Tessera marketing sections',
    thumbnail: { light: '/example-sites/sheetwise.jpg', dark: '/example-sites/sheetwise-dark.jpg' },
  },
  {
    slug: 'ops-console',
    title: 'Ops Console',
    summary: 'An operations dashboard composed strictly from Tessera UI application components and rebuilt dashboard sections.',
    description:
      'This example website is a dashboard-style application surface composed strictly from Tessera UI application components and rebuilt dashboard sections. It shows how an agent can build a denser, workflow-oriented interface while staying inside the component library.',
    category: 'Operations dashboard',
    componentsUsed: [
      'rebuilt-dashboard-ops-dashboard-workspace',
    ],
    route: '/example-sites/ops-console',
    stack: 'Next.js + Tailwind · Tessera dashboard workspace',
    thumbnail: { light: '/example-sites/ops-console.jpg', dark: '/example-sites/ops-console-dark.jpg' },
  },
  {
    slug: 'ledgerline',
    title: 'Ledgerline',
    summary: 'A finance and treasury workspace composed from Tessera UI application components.',
    description:
      'Ledgerline is a fictional financial SaaS app: an entity switcher, KPI sparkline cards for cash, burn, runway and MRR, a brushable cash-balance chart, a transactions grid, invoices with status pills, spending by category, and upcoming payments. Every panel is an existing Tessera application component or reuses one for its styling.',
    category: 'Financial SaaS',
    componentsUsed: [
      'rebuilt-dashboard-finance-workspace',
      'dashboard-sidebar',
      'application-environment-switcher',
      'application-metric-sparkline-card',
      'application-window-range-chart',
      'application-spending-insights-bar',
      'application-transaction-row',
    ],
    route: '/example-sites/ledgerline',
    stack: 'Next.js + Tailwind · 6 Tessera application components',
    thumbnail: { light: '/example-sites/ledgerline.jpg', dark: '/example-sites/ledgerline-dark.jpg' },
  },

]

export function getExampleSites() {
  return exampleSites
}

export function getExampleSite(slug) {
  return exampleSites.find((site) => site.slug === slug) ?? null
}
