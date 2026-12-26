import { getDoc, getDocs } from '../../../../src/lib/content'
import { docMarkdown } from '../../../ui/DocView'

export const dynamic = 'force-static'

export function generateStaticParams() {
  return getDocs()
    .filter(({ slug }) => slug !== 'introduction')
    .map(({ slug }) => ({ slug }))
}

export async function GET(_request, { params }) {
  const { slug } = await params
  return docMarkdown(getDoc(slug))
}
