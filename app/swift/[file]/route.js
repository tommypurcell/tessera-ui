import { getIosPiece, getIosPieces, getIosSources, hasIosSource } from '../../../src/lib/ios-registry'
import { proSourceLocked } from '../../../src/lib/pricing'

// /swift/<slug>.swift: a SwiftUI piece's code as one plain-text file (its
// drop-in component files, or the whole app for a demo-app piece), for the
// homepage quick look's "Copy Swift" button. Written out at build time.
// Pro pieces get no file once Pro is on sale (proSourceLocked).
export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return getIosPieces()
    .filter((piece) => !(proSourceLocked && piece.tier === 'pro') && hasIosSource(piece))
    .map((piece) => ({ file: `${piece.slug}.swift` }))
}

export async function GET(_request, { params }) {
  const { file } = await params
  const piece = getIosPiece(file.replace(/\.swift$/, ''))
  if (!piece) {
    return new Response('Not found', { status: 404 })
  }
  const sources = getIosSources(piece)
  const own = sources.filter((source) => source.role === 'component' && source.language === 'swift')
  // A demo-app piece has no drop-in file: copy its whole app, every Swift file.
  const files = own.length > 0 ? own : sources.filter((source) => source.language === 'swift')
  const text =
    files.length === 1
      ? files[0].code
      : files.map((source) => `// ${source.filename}\n\n${source.code.trimEnd()}\n`).join('\n')
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
