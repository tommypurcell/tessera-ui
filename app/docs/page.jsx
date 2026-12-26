import { getDoc } from '../../src/lib/content'
import DocView, { docMetadata } from '../ui/DocView'

export const metadata = docMetadata(getDoc('introduction'))

export default function DocsPage() {
  return <DocView doc={getDoc('introduction')} />
}
