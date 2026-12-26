// Keeps Pro source out of the public repo.
//
//   node scripts/export-pro-source.mjs --to ../tessera-ui-pro   # copy Pro files into a checkout of the private repo
//   node scripts/export-pro-source.mjs                          # only refresh the .gitignore list
//
// Pro files are every `tsx/` folder of a registry/components entry with "tier": "pro" and
// every `swift/` folder of a registry/ios piece with "tier": "pro". They keep the same paths
// in the private repo. The list in .gitignore (between the markers) is rewritten from the
// registry each run, so run it again whenever a piece becomes Pro.
import fs from 'node:fs'
import path from 'node:path'

const projectRoot = process.cwd()
const IGNORE_START = '# Pro source: lives in the private repo (scripts/export-pro-source.mjs). Do not commit.'
const IGNORE_END = '# End of Pro source'
const targetFlagIndex = process.argv.indexOf('--to')
const targetRoot = targetFlagIndex === -1 ? null : path.resolve(process.argv[targetFlagIndex + 1])

function findRegistryFiles(directoryPath) {
  return fs.readdirSync(directoryPath, { withFileTypes: true }).flatMap((directoryEntry) => {
    const entryPath = path.join(directoryPath, directoryEntry.name)
    if (directoryEntry.isDirectory()) {
      return findRegistryFiles(entryPath)
    }
    return directoryEntry.name === 'registry.json' ? [entryPath] : []
  })
}

// Folders (relative, with a trailing slash) that hold Pro source.
const proSourceFolders = findRegistryFiles(path.join(projectRoot, 'registry'))
  .filter((registryFile) => JSON.parse(fs.readFileSync(registryFile, 'utf8')).tier === 'pro')
  .map((registryFile) => {
    const entryDirectory = path.relative(projectRoot, path.dirname(registryFile)).split(path.sep).join('/')
    return `${entryDirectory}/${entryDirectory.startsWith('registry/ios/') ? 'swift' : 'tsx'}/`
  })
  .sort()

if (targetRoot) {
  let copiedCount = 0
  for (const folder of proSourceFolders) {
    const sourceFolder = path.join(projectRoot, folder)
    if (!fs.existsSync(sourceFolder)) {
      continue
    }
    fs.cpSync(sourceFolder, path.join(targetRoot, folder), { recursive: true })
    copiedCount += fs.readdirSync(sourceFolder).length
  }
  console.log(`Copied ${copiedCount} files from ${proSourceFolders.length} Pro folders to ${targetRoot}.`)
}

const gitignorePath = path.join(projectRoot, '.gitignore')
const gitignoreText = fs.readFileSync(gitignorePath, 'utf8')
const ignoreBlock = [IGNORE_START, ...proSourceFolders.map((folder) => `/${folder}`), IGNORE_END].join('\n')
const blockPattern = new RegExp(`${IGNORE_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${IGNORE_END}`)
const updatedGitignore = blockPattern.test(gitignoreText)
  ? gitignoreText.replace(blockPattern, ignoreBlock)
  : `${gitignoreText.trimEnd()}\n\n${ignoreBlock}\n`
fs.writeFileSync(gitignorePath, updatedGitignore)
console.log(`.gitignore lists ${proSourceFolders.length} Pro source folders.`)
