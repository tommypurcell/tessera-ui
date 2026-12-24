import { getSearchItems } from '../../src/lib/content'

export const dynamic = 'force-static'

// The header search loads this the first time the dialog opens, so pages
// don't each carry the whole index.
export async function GET() {
  return Response.json(getSearchItems())
}
