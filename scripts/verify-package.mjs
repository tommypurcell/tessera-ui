import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const registryRoot = path.join(process.cwd(), 'public', 'registry')
const indexPath = path.join(registryRoot, 'registry.json')
const skillPath = path.join(process.cwd(), 'skills', 'tessera-ui', 'SKILL.md')

if (!fs.existsSync(indexPath)) {
  throw new Error('Generated registry index is missing.')
}

if (!fs.existsSync(skillPath)) {
  throw new Error('Agent skill is missing.')
}

const index = JSON.parse(fs.readFileSync(indexPath, 'utf8'))
if (index.componentCount !== index.components.length) {
  throw new Error(`Registry count mismatch: ${index.componentCount} != ${index.components.length}`)
}

const ids = new Set()
let fileCount = 0
for (const summary of index.components) {
  if (ids.has(summary.id)) {
    throw new Error(`Duplicate registry id: ${summary.id}`)
  }
  ids.add(summary.id)
  const manifestPath = path.join(registryRoot, 'components', `${summary.id}.json`)
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing manifest: ${summary.id}`)
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  // Whatever ships to npm is public for good: no Pro source, ever (prepack builds it withheld).
  const proFilesDirectory = path.join(registryRoot, 'files', summary.id)
  if (manifest.access?.tier === 'pro' && (manifest.files.length > 0 || fs.existsSync(proFilesDirectory))) {
    throw new Error(`Pro source in the package: ${summary.id}. Pack with \`npm pack\` (prepack withholds it).`)
  }
  for (const sourceFile of manifest.files) {
    const sourcePath = path.resolve(registryRoot, sourceFile.path)
    if (!sourcePath.startsWith(`${registryRoot}${path.sep}`) || !fs.existsSync(sourcePath)) {
      throw new Error(`Missing or unsafe source for ${summary.id}: ${sourceFile.path}`)
    }
    const hash = crypto.createHash('sha256').update(fs.readFileSync(sourcePath)).digest('hex')
    if (hash !== sourceFile.sha256) {
      throw new Error(`Checksum mismatch: ${sourceFile.path}`)
    }
    fileCount += 1
  }
}

const iosIndexPath = path.join(registryRoot, 'ios.json')
if (fs.existsSync(iosIndexPath)) {
  for (const { slug, tier } of JSON.parse(fs.readFileSync(iosIndexPath, 'utf8')).pieces) {
    const swiftDirectory = path.join(registryRoot, 'ios', slug)
    if (tier === 'pro' && fs.existsSync(swiftDirectory) && fs.readdirSync(swiftDirectory).length > 0) {
      throw new Error(`Pro Swift in the package: ios/${slug}. Pack with \`npm pack\` (prepack withholds it).`)
    }
  }
}

console.log(`Verified ${index.componentCount} component manifests and ${fileCount} source files.`)
