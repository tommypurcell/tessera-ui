import { getDoc } from '../../../src/lib/content'
import { docMarkdown } from '../../ui/DocView'

export const dynamic = 'force-static'

export function GET() {
  return docMarkdown(getDoc('introduction'))
}
