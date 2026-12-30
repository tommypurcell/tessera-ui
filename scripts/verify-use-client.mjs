import fs from 'node:fs'
import path from 'node:path'

// Fails when a component TSX file calls a React hook (or imports one) without a leading 'use client' directive.
// Next.js server components cannot use hooks, so a copied file would break the moment it is imported.
const componentsRoot = path.join(process.cwd(), 'registry', 'components')
const HOOK_USAGE_PATTERN = /\b(useState|useEffect|useLayoutEffect|useRef|useReducer|useMemo|useCallback|useId|useContext|useTransition|useDeferredValue|useSyncExternalStore|useImperativeHandle)\s*[<(]/
const USE_CLIENT_PATTERN = /^\s*(\/\*[\s\S]*?\*\/\s*|\/\/[^\n]*\n\s*)*['"]use client['"]/

function findTsxFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((directoryEntry) => {
    const entryPath = path.join(directory, directoryEntry.name)
    if (directoryEntry.isDirectory()) {return findTsxFiles(entryPath)}
    return directoryEntry.isFile() && directoryEntry.name.endsWith('.tsx') ? [entryPath] : []
  })
}

const offendingFiles = findTsxFiles(componentsRoot).filter((filePath) => {
  const fileSource = fs.readFileSync(filePath, 'utf8')
  return HOOK_USAGE_PATTERN.test(fileSource) && !USE_CLIENT_PATTERN.test(fileSource)
})

if (offendingFiles.length > 0) {
  console.error(`These component files use React hooks but do not start with 'use client':`)
  for (const offendingFile of offendingFiles) {console.error(`  ${path.relative(process.cwd(), offendingFile)}`)}
  process.exit(1)
}
console.log(`'use client' check passed for ${findTsxFiles(componentsRoot).length} component source files.`)
