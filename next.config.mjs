import fs from 'node:fs'

// The two Pro dashboard workspaces the example sites render. Pro TSX lives in the private
// repo (scripts/fetch-pro-source.mjs copies it in for production); a build without it
// gets a placeholder instead of failing.
const proWorkspaceDirectory = './registry/components/application/rebuilt-dashboard/tsx'
const hasProWorkspaces = fs.existsSync(`${proWorkspaceDirectory}/FinanceWorkspace.tsx`)
const placeholderModule = './app/example-sites/ProWorkspacePlaceholder.jsx'

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets the dev server be opened from a phone over Tailscale or the LAN.
  allowedDevOrigins: ["100.81.109.80", "10.10.0.66"],
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  turbopack: {
    resolveAlias: {
      '@pro-workspaces/finance': hasProWorkspaces ? `${proWorkspaceDirectory}/FinanceWorkspace.tsx` : placeholderModule,
      '@pro-workspaces/ops': hasProWorkspaces ? `${proWorkspaceDirectory}/OpsDashboardWorkspace.tsx` : placeholderModule,
    },
  },
}

export default nextConfig
