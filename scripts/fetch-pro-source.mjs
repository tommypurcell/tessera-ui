// Puts the Pro source back into this checkout before a build.
//
// Pro TSX (registry/components/*/*/tsx/) and Pro Swift (registry/ios/*/swift/) live in the
// private repo, at the same paths. The production build needs them for prop metadata and,
// while Pro is in preview, for the pages. With PRO_REPO_TOKEN set (a read-only GitHub token
// for the private repo) this clones it and copies in every file this checkout lacks. Without
// the token it does nothing: the build still passes and treats Pro source as withheld.
//
//   PRO_REPO_TOKEN=github_pat_... node scripts/fetch-pro-source.mjs
//
// The copied paths are in .gitignore (scripts/export-pro-source.mjs keeps that list), so
// they can't be committed to the public repo by accident.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const projectRoot = process.cwd()
const proRepository = process.env.NEXT_PUBLIC_PRO_REPO || 'tessera-ui/tessera-ui-pro'
const accessToken = process.env.PRO_REPO_TOKEN

function copyMissingFiles(sourceDirectory, targetDirectory) {
  let copiedCount = 0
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

if (!accessToken) {
  console.log('PRO_REPO_TOKEN not set: building without Pro source (treated as withheld).')
} else {
  const checkoutDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-pro-'))
  try {
    execFileSync(
      'git',
      ['clone', '--depth', '1', '--quiet', `https://x-access-token:${accessToken}@github.com/${proRepository}.git`, checkoutDirectory],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    )
  } catch {
    // The URL holds the token, so never print git's own message.
    console.error(`Could not clone ${proRepository}. Check PRO_REPO_TOKEN can read it.`)
    process.exit(1)
  }
  const copiedCount = copyMissingFiles(path.join(checkoutDirectory, 'registry'), path.join(projectRoot, 'registry'))
  fs.rmSync(checkoutDirectory, { recursive: true, force: true })
  console.log(`Copied ${copiedCount} Pro source files from ${proRepository}.`)
}
