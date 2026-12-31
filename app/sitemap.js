import { getBlogPosts, getCollection, getCollectionNames, getDocs } from '../src/lib/content'
import { getExampleSites } from '../src/data/example-sites'
import { getIosPieces } from '../src/lib/ios-registry'
import { absoluteUrl } from '../src/lib/site'

export const dynamic = 'force-static'

export default function sitemap() {
  const base = [
    '',
    '/blog',
    '/rss.xml',
    '/tools',
    '/tools/dark-mode-generator',
    '/tools/theme-playground',
    '/tools/typography-mapper',
    '/example-sites',
    '/pricing',
    '/pro',
    '/components',
    '/ios',
    '/docs/agents',
    '/terms',
    '/privacy',
    '/refunds',
    '/license',
    '/contact',
  ]

  const componentUrls = getCollectionNames().flatMap((category) => [
    `/components/${category}`,
    ...getCollection(category).map((component) => `/components/${category}/${component.slug}`),
  ])

  const iosUrls = getIosPieces().map((piece) => `/ios/${piece.slug}`)

  const exampleSiteUrls = getExampleSites().map((site) => site.route)

  const docUrls = getDocs().map((doc) => doc.href)

  // The site is built with trailingSlash, so each page's real address ends in "/". No
  // lastModified: a build date on every URL tells search engines nothing.
  const withTrailingSlash = (path) => (path === '' || path.endsWith('/') || /\.[a-z]+$/.test(path) ? path || '/' : `${path}/`)

  return [...base, ...docUrls, ...componentUrls, ...iosUrls, ...exampleSiteUrls, ...getBlogPosts().map((post) => `/blog/${post.slug}`)].map((path) => ({
    url: absoluteUrl(withTrailingSlash(path)),
  }))
}
