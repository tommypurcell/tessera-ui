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
  // Pro templates: each is one Pro component, shown whole. `template` is its
  // slug in the templates collection (its example page and component page).
  ...[
    {
      slug: 'kestrel',
      template: 'agent-product-landing',
      title: 'Kestrel',
      category: 'AI agent product landing page',
      summary: 'A landing page for a fictional AI agent product.',
      description:
        'Kestrel is a fictional AI agent product. The page opens on a scripted agent run that ends in an approve-and-publish step, then a glow bento, a tabbed product deep-dive, Free / Pro / Team pricing with a yearly toggle, testimonials and an FAQ.',
    },
    {
      slug: 'relay',
      template: 'developer-api-landing',
      title: 'Relay',
      category: 'Developer API landing page',
      summary: 'A landing page for a fictional developer API.',
      description:
        'Relay is a fictional developer API. The page has curl, TypeScript and Python code tabs with copy buttons, a live deliveries ticker, benchmarks, a usage-based pricing calculator, testimonials and an FAQ.',
    },
    {
      slug: 'loop',
      template: 'mobile-app-landing',
      title: 'Loop',
      category: 'Mobile app landing page',
      summary: 'A landing page for a fictional consumer mobile app.',
      description:
        'Loop is a fictional consumer mobile app. The page has two iPhone frames with a tappable Today screen, store badges, rating proof, bento benefits, a scrolling strip of app screens, pricing, reviews and an FAQ.',
    },
  ].map((site) => ({
    ...site,
    pro: true,
    componentsUsed: [`templates-${site.template}`],
    route: `/example-sites/${site.slug}`,
    stack: 'One Pro template · React + Tailwind source',
    example: { light: `/examples/templates/${site.template}/1.html`, dark: `/examples/templates/${site.template}/1-dark.html` },
    component: `/components/templates/${site.template}`,
    thumbnail: {
      light: `/screenshots/components/templates-${site.template}/${site.template}-1.jpg`,
      dark: `/screenshots/components/templates-${site.template}/${site.template}-1-dark.jpg`,
    },
  })),
]

export function getExampleSites() {
  return exampleSites
}

export function getExampleSite(slug) {
  return exampleSites.find((site) => site.slug === slug) ?? null
}
