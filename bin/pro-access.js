// Tessera Pro on the command line: the saved Pro token and the calls that use it.
//
// A buyer gets a token on the thanks page after checkout and runs `tessera-ui login <token>`
// once. The token is kept in the user's config folder (never in the project, so it cannot be
// committed) and sent to the Pro server, which checks it and returns one source file at a time.
//
// A buyer who gave a GitHub username at checkout also has read access to the private Pro repo.
// `tessera-ui login --github` uses that instead: Pro files are read with the buyer's own `gh`
// (GitHub CLI) login, straight from GitHub. Nothing of theirs is sent to the Pro server. It is
// also the way back in for a buyer who lost their token.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const defaultProApiUrl = 'https://tessera-ui-fulfillment.vercel.app'
export const pricingUrl = 'https://www.tessera-ui.com/pricing'
// What readProToken() returns for a `login --github` machine, in place of a token.
export const githubAccess = 'github'

function proRepository() {
  return process.env.TESSERA_PRO_REPO ?? 'tommypurcell-mobile-apps/tessera-ui-pro'
}

function runGithubCli(args) {
  const result = spawnSync('gh', args, { maxBuffer: 32 * 1024 * 1024 })
  if (result.error?.code === 'ENOENT') {
    throw new Error('the GitHub CLI (`gh`) is not installed. Install it from https://cli.github.com, run `gh auth login`, then try again.')
  }
  if (result.status !== 0) {
    throw new Error(
      `GitHub would not let this account read ${proRepository()}. Accept the invitation GitHub emailed after your purchase (or run \`gh auth login\` as the account you gave at checkout), then try again.`,
    )
  }
  return result.stdout
}

function credentialsPath() {
  const configRoot =
    process.env.TESSERA_UI_CONFIG_DIR ??
    path.join(process.env.XDG_CONFIG_HOME ?? path.join(os.homedir(), '.config'), 'tessera-ui')
  return path.join(configRoot, 'credentials.json')
}

// TESSERA_PRO_TOKEN wins, so CI and agents can use Pro without a login step.
export function readProToken() {
  if (process.env.TESSERA_PRO_TOKEN) {
    return process.env.TESSERA_PRO_TOKEN.trim()
  }
  try {
    const credentials = JSON.parse(fs.readFileSync(credentialsPath(), 'utf8'))
    return credentials.proToken ?? (credentials.proSource === githubAccess ? githubAccess : null)
  } catch {
    return null
  }
}

function saveCredentials(credentials) {
  const filePath = credentialsPath()
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 })
  fs.writeFileSync(filePath, `${JSON.stringify(credentials, null, 2)}\n`, { mode: 0o600 })
  return filePath
}

export function saveProToken(proToken) {
  return saveCredentials({ proToken })
}

// Checks that this machine's `gh` login can read the Pro repo, then remembers to use it.
export function saveGithubAccess() {
  runGithubCli(['api', `repos/${proRepository()}`, '--jq', '.full_name'])
  return saveCredentials({ proSource: githubAccess })
}

export function clearProToken() {
  const filePath = credentialsPath()
  const hadToken = fs.existsSync(filePath)
  fs.rmSync(filePath, { force: true })
  return hadToken
}

export function proApiUrl(options, config) {
  const candidate = options['pro-api'] ?? process.env.TESSERA_PRO_API ?? config?.proApiUrl ?? defaultProApiUrl
  return candidate.replace(/\/$/, '')
}

async function proRequest(apiUrl, pathAndQuery, proToken) {
  let response
  try {
    response = await fetch(`${apiUrl}${pathAndQuery}`, { headers: { authorization: `Bearer ${proToken}` } })
  } catch (error) {
    throw new Error(`could not reach the Tessera Pro server (${apiUrl}): ${error.message}`, { cause: error })
  }
  if (response.ok) {
    return response
  }
  const body = await response.json().catch(() => null)
  throw new Error(body?.error ?? `the Tessera Pro server answered ${response.status}`)
}

// Resolves to { pro: true, plan } or throws with the server's reason.
export async function verifyProToken(apiUrl, proToken) {
  if (proToken === githubAccess) {
    runGithubCli(['api', `repos/${proRepository()}`, '--jq', '.full_name'])
    return { pro: true, plan: `through your GitHub access to ${proRepository()}` }
  }
  return (await proRequest(apiUrl, '/api/pro/verify', proToken)).json()
}

// One Pro source file by its path in the private repo (registry/...).
export async function fetchProFile(apiUrl, proToken, repositoryPath) {
  if (proToken === githubAccess) {
    return runGithubCli(['api', '-H', 'Accept: application/vnd.github.raw+json', `repos/${proRepository()}/contents/${repositoryPath}`])
  }
  const response = await proRequest(apiUrl, `/api/pro/file?path=${encodeURIComponent(repositoryPath)}`, proToken)
  return Buffer.from(await response.arrayBuffer())
}

export function proRequiredMessage(title) {
  return [
    `${title} is a Tessera Pro piece.`,
    `  Get Pro (every Pro component and SwiftUI piece): ${pricingUrl}`,
    '  Already have Pro? Run `npx tessera-ui login <your Pro token>` once, then run this again.',
    '  Lost the token? `npx tessera-ui login --github` works with the GitHub account you gave at checkout.',
  ].join('\n')
}
