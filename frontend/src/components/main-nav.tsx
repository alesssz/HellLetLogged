'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface Page { href: string, name: string }

const ENTRIES: { name: string, pages: [Page, ...Page[]] }[] = [
  { name: 'Matches', pages: [{ href: '/matches', name: 'Matches' }] },
  { name: 'Stats', pages: [{ href: '/overview', name: 'Overview' }, { href: '/trends', name: 'Trends' }] },
  { name: 'Roles and maps', pages: [{ href: '/roles', name: 'Roles' }, { href: '/maps', name: 'Maps' }] },
  { name: 'Lists', pages: [{ href: '/lists', name: 'Lists' }] },
]

/** In the header on a PC, at the bottom of a smaller screen. An entry opens the first of its pages. */
export function MainNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Main" className="flex flex-1 gap-1 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:justify-around max-lg:border-t max-lg:border-border max-lg:bg-background max-lg:p-2">
      {ENTRIES.map(({ name, pages }) => (
        <Link
          key={name}
          href={pages[0].href}
          aria-current={pages.some(({ href }) => href === pathname) ? 'page' : undefined}
          className="rounded-[10px] px-4 py-2.5 font-medium whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:text-primary max-sm:px-2"
        >
          {name}
        </Link>
      ))}
    </nav>
  )
}

/** The pages of the same entry, beside the title. */
export function PageTabs() {
  const pathname = usePathname()
  const entry = ENTRIES.find(({ pages }) => pages.some(({ href }) => href === pathname))
  return entry && entry.pages.length > 1 && (
    <nav aria-label={entry.name} className="flex gap-1 rounded-xl bg-card p-1 max-sm:w-full">
      {entry.pages.map(({ href, name }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? 'page' : undefined}
          className="rounded-lg px-4.5 py-1.5 text-center font-medium text-muted-foreground hover:text-foreground aria-[current=page]:bg-raised aria-[current=page]:text-primary max-sm:flex-1"
        >
          {name}
        </Link>
      ))}
    </nav>
  )
}
