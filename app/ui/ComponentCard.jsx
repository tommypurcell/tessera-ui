import Link from 'next/link'

export default function ComponentCard({ component }) {
  const count = component.components.length
  const { light, dark } = component.thumbnails ?? {}
  return (
    <li>
      <Link
        href={`/components/${component.category}/${component.slug}`}
        className="group block overflow-hidden rounded-2xl border border-gray-200 bg-white transition hover:border-gray-300"
      >
        <div className="relative aspect-[16/9] overflow-hidden border-b border-gray-200 bg-gray-50">
          {light && (
            <img
              src={light}
              alt=""
              loading="lazy"
              className={`size-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02] ${dark ? 'dark:hidden' : ''}`}
            />
          )}
          {dark && (
            <img
              src={dark}
              alt=""
              loading="lazy"
              className={`size-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02] ${light ? 'hidden dark:block' : ''}`}
            />
          )}
        </div>
        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-medium text-gray-950">{component.title}</h3>
            {component.updated && (
              <span className="shrink-0 text-xs font-medium text-blue-600 dark:text-blue-400">Updated</span>
            )}
          </div>
          <p className="mt-1 line-clamp-1 text-sm text-gray-500">
            {count} {count === 1 ? 'variant' : 'variants'}
            {component.description ? ` · ${component.description}` : ''}
          </p>
        </div>
      </Link>
    </li>
  )
}
