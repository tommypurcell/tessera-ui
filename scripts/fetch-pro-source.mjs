// Puts the Pro source back into this checkout before a build.
//
// Pro TSX (registry/components/*/*/tsx/) and Pro Swift (registry/ios/*/swift/) live in the
// private repo, at the same paths. The production build needs them for prop metadata and,
// while Pro is in preview, for the pages. With access to the private repo this clones it and
// copies in every file this checkout lacks. Without access it does nothing: the build still
// passes and treats Pro source as withheld.
//
// Access, either one:
//   PRO_REPO_DEPLOY_KEY  the repo's read-only deploy key (the private key, base64 so it fits
//                        one line): base64 < ~/Documents/_secrets/tessera-pro-deploy-key | tr -d '\n'
//   PRO_REPO_TOKEN       a GitHub token that can read the repo
//
// The copied paths are in .gitignore (scripts/export-pro-source.mjs keeps that list), so
// they can't be committed to the public repo by accident.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const projectRoot = process.cwd()
const proRepository = process.env.NEXT_PUBLIC_PRO_REPO || 'tommypurcell-mobile-apps/tessera-ui-pro'
const accessToken = process.env.PRO_REPO_TOKEN
const deployKeyBase64 = process.env.PRO_REPO_DEPLOY_KEY

// A piece folder (registry/<kind>/<slug>) whose registry.json is not in this checkout belongs to
// another branch (for example a piece from an unmerged PR). Copying only its source would leave a
// folder the registry builders cannot read and that .gitignore does not cover, so a later
// `git add -A` would put Pro source in this public repo. Skip it.
function isOrphanPieceFolder(sourceDirectory, targetDirectory) {
  const relativeParts = path.relative(path.join(projectRoot, 'registry'), targetDirectory).split(path.sep)
  // registry/ios/<slug> or registry/components/<group>/<slug>
  const isPieceFolder =
    (relativeParts.length === 2 && relativeParts[0] === 'ios') ||
    (relativeParts.length === 3 && relativeParts[0] === 'components')
  return isPieceFolder && !fs.existsSync(path.join(targetDirectory, 'registry.json'))
}

function copyMissingFiles(sourceDirectory, targetDirectory) {
  let copiedCount = 0
  if (isOrphanPieceFolder(sourceDirectory, targetDirectory)) {
    return copiedCount
  }
  for (const directoryEntry of fs.readdirSync(sourceDirectory, { withFileTypes: true })) {
    const sourcePath = path.join(sourceDirectory, directoryEntry.name)
    const targetPath = path.join(targetDirectory, directoryEntry.name)
    if (directoryEntry.isDirectory()) {
      copiedCount += copyMissingFiles(sourcePath, targetPath)
    } else if (!fs.existsSync(targetPath)) {
      fs.mkdirSync(targetDirectory, { recursive: true })
      fs.copyFileSync(sourcePath, targetPath)
      copiedCount += 1
    }
  }
  return copiedCount
}

if (!accessToken && !deployKeyBase64) {
  console.log('No PRO_REPO_DEPLOY_KEY or PRO_REPO_TOKEN: building without Pro source (treated as withheld).')
} else {
  const workDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-pro-'))
  const checkoutDirectory = path.join(workDirectory, 'repo')
  const cloneEnvironment = { ...process.env }
  let cloneUrl = `https://x-access-token:${accessToken}@github.com/${proRepository}.git`
  if (deployKeyBase64) {
    const keyPath = path.join(workDirectory, 'deploy-key')
    const privateKey = Buffer.from(deployKeyBase64, 'base64').toString('utf8').trim()
    fs.writeFileSync(keyPath, `${privateKey}\n`, { mode: 0o600 })
    const knownHostsPath = path.join(workDirectory, 'known_hosts')
    cloneEnvironment.GIT_SSH_COMMAND = `ssh -i ${keyPath} -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o UserKnownHostsFile=${knownHostsPath}`
    cloneUrl = `git@github.com:${proRepository}.git`
  }
  try {
    execFileSync('git', ['clone', '--depth', '1', '--quiet', cloneUrl, checkoutDirectory], {
      env: cloneEnvironment,
      stdio: ['ignore', 'ignore', 'pipe'],
    })
  } catch {
    // The URL can hold a token, so never print git's own message.
    fs.rmSync(workDirectory, { recursive: true, force: true })
    console.error(`Could not clone ${proRepository}. Check PRO_REPO_DEPLOY_KEY or PRO_REPO_TOKEN can read it.`)
    process.exit(1)
  }
  const copiedCount = copyMissingFiles(path.join(checkoutDirectory, 'registry'), path.join(projectRoot, 'registry'))
  fs.rmSync(workDirectory, { recursive: true, force: true })
  console.log(`Copied ${copiedCount} Pro source files from ${proRepository}.`)
}
