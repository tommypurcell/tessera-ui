export const exampleSites = [
  {
    slug: 'agent-workspace',
    title: 'Agent Workspace',
    summary: 'A SaaS marketing site composed strictly from Tessera UI registry sections and marketing components.',
    description:
      'This example website is a portfolio-ready landing page composed strictly from Tessera UI registry sections and marketing components. It shows an agent using the open source library as the source of truth instead of creating bespoke interface sections.',
    category: 'SaaS landing page',
    componentsUsed: [
      'rebuilt-sections-agent-workspace-header',
      'rebuilt-sections-agent-workspace-hero',
      'rebuilt-sections-agent-workspace-trust-strip',
      'rebuilt-sections-agent-workspace-workflow',
      'rebuilt-sections-agent-workspace-pricing',
      'rebuilt-sections-agent-workspace-closing-cta',
      'application-billing-toggle',
    ],
    route: '/example-sites/agent-workspace',
    thumbnail: {
      light: '/images/example-sites/agent-workspace.jpg',
      dark: '/images/example-sites/agent-workspace-dark.jpg',
    },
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
    thumbnail: {
      light: '/images/example-sites/ops-console.jpg',
      dark: '/images/example-sites/ops-console-dark.jpg',
    },
  },
  {
    slug: 'docs-site',
    title: 'Docs Site',
    summary: 'A documentation website composed strictly from Tessera UI application and marketing components.',
    description:
      'This example website is a documentation site shell composed strictly from Tessera UI components — a top bar, a grouped sidebar nav, prose content, a terminal-style code block, and a callout. It shows how an agent can assemble a content-first surface entirely from the component library.',
    category: 'Documentation site',
    componentsUsed: [
      'rebuilt-sections-docs-site-workspace',
      'building-blocks-callouts',
    ],
    route: '/example-sites/docs-site',
    thumbnail: {
      light: '/images/example-sites/docs-site.jpg',
      dark: '/images/example-sites/docs-site-dark.jpg',
    },
  },
  {
    slug: 'analytics',
    title: 'Analytics Dashboard',
    summary: 'A product analytics dashboard built from Tessera UI charts, metric grids, tables, and a date-range picker.',
    description:
      'This example website is a SaaS product analytics dashboard composed from Tessera UI application components: a sidebar layout shell, a date-range picker, a metric trend grid, stacked area and line charts, a retention curve, and a sortable data table. It shows how an agent can assemble a dense, data-first surface from the component library.',
    category: 'Analytics dashboard',
    componentsUsed: [
      'application-sidebar-layout-shell',
      'application-date-range-picker',
      'application-metric-trend-grid',
      'application-stacked-area-chart',
      'application-charts',
      'application-retention-curve-chart',
      'application-data-table',
    ],
    route: '/example-sites/analytics',
    thumbnail: {
      light: '/images/example-sites/analytics.jpg',
      dark: '/images/example-sites/analytics-dark.jpg',
    },
  },
  {
    slug: 'crm',
    title: 'Sales CRM',
    summary: 'A sales CRM with a deal pipeline, contacts table, and billing settings built from Tessera UI components.',
    description:
      'This example website is a sales CRM composed from Tessera UI application components: a sidebar layout shell, deal pipeline stages, a contacts table, an activity feed, and a billing settings view with a plan billing card, billing toggle, and invoice table. It shows how an agent can build a multi-view workspace from the component library.',
    category: 'CRM and billing',
    componentsUsed: [
      'application-sidebar-layout-shell',
      'application-deal-pipeline-stage',
      'application-data-table',
      'application-activity-feed',
      'application-plan-billing-card',
      'application-billing-toggle',
      'application-invoice-table',
    ],
    route: '/example-sites/crm',
    thumbnail: {
      light: '/images/example-sites/crm.jpg',
      dark: '/images/example-sites/crm-dark.jpg',
    },
  },
]

export function getExampleSites() {
  return exampleSites
}

export function getExampleSite(slug) {
  return exampleSites.find((site) => site.slug === slug) ?? null
}
