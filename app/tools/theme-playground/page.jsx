import { SEO_DESCRIPTION_THEME_PLAYGROUND, SEO_TITLE_THEME_PLAYGROUND } from '../../../src/constants/seo'
import ThemePlayground from './ThemePlayground'

export const metadata = {
  title: SEO_TITLE_THEME_PLAYGROUND,
  description: SEO_DESCRIPTION_THEME_PLAYGROUND,
  alternates: { canonical: '/tools/theme-playground' },
}

export default function ThemePlaygroundPage() {
  return <ThemePlayground />
}
