// `tessera-ui add --swift <slug>`: copies a SwiftUI piece into an Xcode project or Swift package.
//
// Copy and own, like the web side: the Swift files land in <app folder>/Tessera/<Piece>/ and are
// the user's to edit. Nothing in the .xcodeproj is rewritten. Xcode 16+ projects use folders
// that pick up new files by themselves; for older projects the CLI says to drag the folder in.
import fs from 'node:fs'
import path from 'node:path'

const skippedDirectoryNames = new Set(['.build', '.git', 'build', 'DerivedData', 'node_modules', 'Pods'])
const maximumScanDepth = 6

function childDirectories(directory) {
  return fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.') && !skippedDirectoryNames.has(entry.name))
    .map((entry) => entry.name)
}

function swiftFilesUnder(directory, depth = 0) {
  if (depth > maximumScanDepth || !fs.existsSync(directory)) {
    return []
  }
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      return skippedDirectoryNames.has(entry.name) || entry.name.endsWith('.xcodeproj')
        ? []
        : swiftFilesUnder(entryPath, depth + 1)
    }
    return entry.name.endsWith('.swift') ? [entryPath] : []
  })
}

// What kind of Apple project `cwd` is, and the folder its app code lives in.
export function findSwiftProject(cwd) {
  const entries = fs.readdirSync(cwd)
  const xcodeProjectName = entries.find((entry) => entry.endsWith('.xcodeproj'))
  if (xcodeProjectName) {
    const projectName = xcodeProjectName.replace(/\.xcodeproj$/, '')
    const projectFilePath = path.join(cwd, xcodeProjectName, 'project.pbxproj')
    const projectFile = fs.existsSync(projectFilePath) ? fs.readFileSync(projectFilePath, 'utf8') : ''
    const deploymentTargets = [...projectFile.matchAll(/IPHONEOS_DEPLOYMENT_TARGET = ([\d.]+);/g)].map((match) =>
      Number.parseFloat(match[1]),
    )
    // The app folder is the one named after the project, else the first folder holding Swift.
    const sourceFolderName = fs.existsSync(path.join(cwd, projectName))
      ? projectName
      : childDirectories(cwd).find((name) => swiftFilesUnder(path.join(cwd, name)).length > 0)
    return {
      kind: 'xcode',
      name: xcodeProjectName,
      sourceDirectory: sourceFolderName ? path.join(cwd, sourceFolderName) : cwd,
      // Xcode 16 "buildable folders": files added on disk join the target with no project edit.
      addsNewFilesAutomatically: projectFile.includes('PBXFileSystemSynchronizedRootGroup'),
      minimumDeploymentTarget: deploymentTargets.length ? Math.min(...deploymentTargets) : null,
    }
  }
  if (entries.includes('Package.swift')) {
    const sourcesDirectory = path.join(cwd, 'Sources')
    const targetName = fs.existsSync(sourcesDirectory) ? childDirectories(sourcesDirectory)[0] : null
    return {
      kind: 'package',
      name: 'Package.swift',
      sourceDirectory: targetName ? path.join(sourcesDirectory, targetName) : cwd,
      addsNewFilesAutomatically: true,
      minimumDeploymentTarget: null,
    }
  }
  return null
}

// "liquid-tab-bar" → "LiquidTabBar", the folder a piece is installed into.
export function pieceFolderName(slug) {
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
}

const entryPointPattern = /^([ \t]*)@main\b/gm

// An app can have one @main. A piece that ships as a demo app brings its own, so when the
// project already has one the piece's is commented out and its App struct simply goes unused.
export function withoutEntryPoint(source) {
  return source.replace(
    entryPointPattern,
    '$1// @main  (commented out by tessera-ui: your app already has an entry point)',
  )
}

function projectHasEntryPoint(project, installDirectory) {
  return swiftFilesUnder(project.sourceDirectory).some(
    (filePath) =>
      !filePath.startsWith(`${installDirectory}${path.sep}`) &&
      new RegExp(entryPointPattern.source, 'm').test(fs.readFileSync(filePath, 'utf8')),
  )
}

export function buildSwiftInstallPlan({ cwd, config, options, piece }) {
  const project = findSwiftProject(cwd)
  const baseDirectory =
    options.directory ??
    config?.swiftDirectory ??
    (project ? path.join(path.relative(cwd, project.sourceDirectory), 'Tessera') : 'Tessera')
  const installDirectory = path.resolve(cwd, baseDirectory, pieceFolderName(piece.slug))
  if (!installDirectory.startsWith(`${cwd}${path.sep}`)) {
    throw new Error(`refusing to write outside the project: ${installDirectory}`)
  }
  const minimumIos = Number.parseFloat(piece.requirements.minIOS)
  return {
    cwd,
    piece,
    project,
    installDirectory,
    files: piece.files.map((file) => ({
      file,
      destination: path.join(installDirectory, path.basename(file.path)),
    })),
    // Set to true by the install when a file really had an @main to comment out.
    removedEntryPoint: false,
    removesEntryPoint: Boolean(project) && !options['keep-main'] && projectHasEntryPoint(project, installDirectory),
    deploymentTargetWarning:
      project?.minimumDeploymentTarget && project.minimumDeploymentTarget < minimumIos
        ? `This project targets iOS ${project.minimumDeploymentTarget}; ${piece.title} needs iOS ${piece.requirements.minIOS} or later.`
        : null,
  }
}

export function printSwiftPlan(plan) {
  const { piece, project } = plan
  console.log(`Install plan for ${piece.title} (SwiftUI, ${piece.tier}, iOS ${piece.requirements.minIOS}+)`)
  console.log(`Preview: https://www.tessera-ui.com/ios/${piece.slug}`)
  console.log(`Project: ${project ? project.name : 'no Xcode project or Package.swift here; copying into ./Tessera'}`)
  plan.files.forEach(({ file, destination }) =>
    console.log(`Copy: ${path.basename(file.path)} (${file.role}, ${file.lines} lines) → ${path.relative(plan.cwd, destination)}`),
  )
  if (plan.deploymentTargetWarning) {
    console.log(`Warning: ${plan.deploymentTargetWarning}`)
  }
}

export function printSwiftNextSteps(plan) {
  const { piece, project } = plan
  const { assets, packages } = piece.requirements
  const relativeDirectory = path.relative(plan.cwd, plan.installDirectory)
  console.log('\nNext steps:')
  const steps = []
  if (!project) {
    steps.push(`Drag ${relativeDirectory} into your Xcode project (File → Add Files), "Copy items if needed" off.`)
  } else if (!project.addsNewFilesAutomatically) {
    steps.push(
      `Drag ${relativeDirectory} into the Xcode sidebar once (File → Add Files to "${project.name.replace(/\.xcodeproj$/, '')}"). This project does not pick up new folders by itself.`,
    )
  } else {
    steps.push(`Open Xcode: ${relativeDirectory} is already in your target.`)
  }
  if (plan.removedEntryPoint) {
    steps.push("The piece's @main was commented out because your app already has one.")
  }
  packages.forEach((packageName) => steps.push(`Add the Swift package: ${packageName}`))
  assets.forEach((asset) => steps.push(`Add to your asset catalog: ${asset}`))
  // The registry's paste steps start with "Copy <file> into your Xcode target", which is done.
  piece.install.paste
    .filter((step) => !/^Copy .* into your Xcode target\.?$/i.test(step) && !/Delete the @main/i.test(step))
    .forEach((step) => steps.push(step))
  if (piece.integration.extract.length) {
    steps.push(`Use: ${piece.integration.extract.join(', ')}`)
  }
  steps.forEach((step, index) => console.log(`  ${index + 1}. ${step}`))
  if (piece.integration.note) {
    console.log(`\nNote: ${piece.integration.note}`)
  }
}

// Names a Swift file declares for the whole module (anything not private or nested).
function moduleLevelNames(source) {
  const pattern =
    /^(?:@\w+(?:\([^)]*\))?\s+)*(?:(?:public|internal|final|indirect|nonisolated)\s+)*(?:struct|class|enum|protocol|actor|typealias|func|let|var)\s+([A-Za-z_]\w*)/gm
  return new Set([...source.matchAll(pattern)].map((match) => match[1]))
}

// Fits the downloaded files to what the project already has:
// - a file identical to one already in the project (the pieces share a few helpers) is not copied twice;
// - a file whose name is taken by a different file is renamed, since Xcode refuses two files
//   with one name in a target;
// - names declared on both sides are returned, because Swift will call them redeclarations.
export function reconcileWithProject(plan, downloaded) {
  const searchRoot = plan.project?.sourceDirectory ?? path.dirname(plan.installDirectory)
  const existingFiles = swiftFilesUnder(searchRoot)
    .filter((filePath) => !filePath.startsWith(`${plan.installDirectory}${path.sep}`))
    .map((filePath) => ({ filePath, source: fs.readFileSync(filePath, 'utf8') }))
  const existingNames = new Map()
  for (const { filePath, source } of existingFiles) {
    for (const name of moduleLevelNames(source)) {
      existingNames.set(name, filePath)
    }
  }

  const files = []
  const sharedFiles = []
  const clashes = []
  for (const file of downloaded) {
    const filename = path.basename(file.destination)
    if (!filename.endsWith('.swift')) {
      files.push(file)
      continue
    }
    const source = file.content.toString('utf8')
    const twin = existingFiles.find((existing) => existing.source === source)
    if (twin) {
      sharedFiles.push({ filename, existingPath: twin.filePath })
      continue
    }
    const isNameTaken = existingFiles.some((existing) => path.basename(existing.filePath) === filename)
    files.push(
      isNameTaken
        ? { ...file, destination: path.join(plan.installDirectory, `${pieceFolderName(plan.piece.slug)}${filename}`) }
        : file,
    )
    for (const name of moduleLevelNames(source)) {
      if (existingNames.has(name)) {
        clashes.push({ name, existingPath: existingNames.get(name) })
      }
    }
  }
  return { files, sharedFiles, clashes }
}

export function printReconciliation(plan, { sharedFiles, clashes }) {
  sharedFiles.forEach(({ filename, existingPath }) =>
    console.log(`Skipped ${filename}: the same file is already at ${path.relative(plan.cwd, existingPath)}`),
  )
  if (!clashes.length) {
    return
  }
  const shownClashes = clashes.slice(0, 8)
  console.log(`\nWarning: ${clashes.length} name${clashes.length === 1 ? '' : 's'} in this piece already exist in your project.`)
  console.log('Xcode will report "invalid redeclaration" until one side is renamed or made private:')
  shownClashes.forEach(({ name, existingPath }) => console.log(`  ${name}  (also in ${path.relative(plan.cwd, existingPath)})`))
  if (clashes.length > shownClashes.length) {
    console.log(`  …and ${clashes.length - shownClashes.length} more`)
  }
}

export function scoreSwiftPiece(piece, query) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const title = piece.title.toLowerCase()
  const intent = piece.useWhen.join(' ').toLowerCase()
  const haystack = `${piece.slug} ${title} ${piece.description} ${intent} ${piece.type}`.toLowerCase()
  return words.reduce(
    (score, word) =>
      score + (title.includes(word) ? 8 : 0) + (intent.includes(word) ? 4 : 0) + (haystack.includes(word) ? 1 : 0),
    0,
  )
}
