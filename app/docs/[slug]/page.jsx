import { notFound } from 'next/navigation'

import { getDoc, getDocs } from '../../../src/lib/content'
import DocView, { docMetadata } from '../../ui/DocView'

export const dynamicParams = false

// The introduction is served at /docs.
export function generateStaticParams() {
  return getDocs()
    .filter(({ slug }) => slug !== 'introduction')
    .map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const doc = getDoc(slug)
  return doc ? docMetadata(doc) : {}
}

export default async function DocPage({ params }) {
  const { slug } = await params
  const doc = getDoc(slug)
  if (!doc) {
    notFound()
  }
  return <DocView doc={doc} />
}
