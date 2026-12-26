// Stands in for the Pro dashboard workspaces (rebuilt-dashboard) in a build without
// Pro source: next.config.mjs points @pro-workspaces/* here when the TSX is missing.
// Production builds fetch the real files first (scripts/fetch-pro-source.mjs).
function ProWorkspacePlaceholder() {
  return (
    <div className="flex min-h-96 items-center justify-center rounded-2xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500">
      This dashboard uses Tessera Pro components. Build with PRO_REPO_TOKEN set to see it.
    </div>
  )
}

export const FinanceWorkspace = ProWorkspacePlaceholder
export const OpsDashboardWorkspace = ProWorkspacePlaceholder
