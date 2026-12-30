// Installs every SwiftUI piece into one throwaway Xcode-style project with the CLI, then
// type-checks them all in one module. Two pieces that declare the same name fail here, which
// is exactly what a buyer who adds both would see in Xcode. Needs Xcode (macOS only).
//   node scripts/ios/typecheck-together.mjs            all pieces
//   node scripts/ios/typecheck-together.mjs koi jelly-button
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const projectRoot = process.cwd()
const cliPath = path.join(projectRoot, 'bin', 'tessera-ui.js')
const registryRoot = path.join(projectRoot, 'public', 'registry')
const iosRoot = path.join(projectRoot, 'registry', 'ios')
const requestedSlugs = process.argv.slice(2)
const slugs = (requestedSlugs.length ? requestedSlugs : fs.readdirSync(iosRoot)).filter((slug) =>
  fs.existsSync(path.join(iosRoot, slug, 'registry.json')),
)

const workDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'tessera-ios-together-'))
fs.mkdirSync(path.join(workDirectory, 'Demo.xcodeproj'))
fs.mkdirSync(path.join(workDirectory, 'Demo'))
fs.writeFileSync(
  path.join(workDirectory, 'Demo.xcodeproj', 'project.pbxproj'),
  'IPHONEOS_DEPLOYMENT_TARGET = 26.0;\nPBXFileSystemSynchronizedRootGroup\n',
)
fs.writeFileSync(
  path.join(workDirectory, 'Demo', 'DemoApp.swift'),
  'import SwiftUI\n\n@main\nstruct DemoApp: App {\n  var body: some Scene { WindowGroup { Text("Demo") } }\n}\n',
)

const installWarnings = []
for (const slug of slugs) {
  const output = execFileSync(
    process.execPath,
    [cliPath, 'add', '--swift', slug, '--yes', '--registry', registryRoot],
    { cwd: workDirectory, encoding: 'utf8', env: { ...process.env, TESSERA_PRO_TOKEN: '' } },
  )
  if (output.includes('Warning:') && output.includes('already exist')) {
    installWarnings.push(`${slug}: ${output.split('\n').filter((line) => /^ {2}\S+ {2}\(also in /.test(line)).join(';')}`)
  }
}

function swiftFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name)
    return entry.isDirectory() ? swiftFiles(entryPath) : entry.name.endsWith('.swift') ? [entryPath] : []
  })
}

const sdkPath = execFileSync('xcrun', ['--sdk', 'iphonesimulator', '--show-sdk-path'], { encoding: 'utf8' }).trim()
const files = swiftFiles(path.join(workDirectory, 'Demo'))
const typecheck = spawnSync(
  'xcrun',
  ['swiftc', '-typecheck', '-suppress-warnings', '-sdk', sdkPath, '-target', 'arm64-apple-ios26.0-simulator', ...files],
  { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
)
const errors = typecheck.stderr.split('\n').filter((line) => line.includes('error:'))

installWarnings.forEach((warning) => console.log(`clash  ${warning}`))
errors.slice(0, 60).forEach((error) => console.log(error.replace(`${workDirectory}/Demo/Tessera/`, '')))
console.log(
  `${slugs.length} pieces, ${files.length} Swift files in one module: ${errors.length} errors, ${installWarnings.length} pieces with name clashes (${workDirectory})`,
)
if (errors.length || installWarnings.length) {
  process.exitCode = 1
} else {
  fs.rmSync(workDirectory, { recursive: true, force: true })
}
