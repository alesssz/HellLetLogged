'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface Page { href: string, name: string }

interface Entry {
  name: string
  /** Where there is little room. */
  short?: string
  /** The path of a drawing 24 by 24. */
  icon: string
  pages: [Page, ...Page[]]
}

const ENTRIES: Entry[] = [
  { name: 'Matches', icon: 'M4 6h16M4 12h16M4 18h10', pages: [{ href: '/matches', name: 'Matches' }] },
  { name: 'Stats', icon: 'M4 20v-9M10 20V4M16 20v-6M21 20H3', pages: [{ href: '/overview', name: 'Overview' }, { href: '/trends', name: 'Trends' }, { href: '/to-improve', name: 'To improve' }] },
  { name: 'Roles and maps', short: 'Roles', icon: 'M9 4 3 6.5v13L9 17l6 3 6-2.5v-13L15 7 9 4ZM9 4v13M15 7v13', pages: [{ href: '/roles', name: 'Roles' }, { href: '/maps', name: 'Maps' }] },
  { name: 'Records', icon: 'M8 4h8v6a4 4 0 0 1-8 0V4ZM8 6H4c0 3 1.5 5 4 5M16 6h4c0 3-1.5 5-4 5M12 14v5M8 20h8', pages: [{ href: '/records', name: 'Records' }] },
  { name: 'Opponents', icon: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 2v6M12 16v6M2 12h6M16 12h6', pages: [{ href: '/players', name: 'Players' }, { href: '/clans', name: 'Clans' }] },
  { name: 'Lists', icon: 'm4 6 1.5 1.5L8 5M4 13l1.5 1.5L8 12M4 20l1.5 1.5L8 19M12 6h8M12 13h8M12 20h8', pages: [{ href: '/lists', name: 'Lists' }] },
]

/** In the header on a PC, at the bottom of a smaller screen with a drawing above each name. An entry opens the first of its pages. */
export function MainNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Main" className="flex flex-1 gap-1 max-xl:fixed max-xl:inset-x-0 max-xl:bottom-0 max-xl:justify-center max-xl:gap-0 max-xl:border-t max-xl:border-border max-xl:bg-background max-xl:px-1 max-xl:py-1.5">
      {ENTRIES.map(({ name, short, icon, pages }) => (
        <Link
          key={name}
          href={pages[0].href}
          aria-current={pages.some(({ href }) => href === pathname) ? 'page' : undefined}
          className="rounded-[10px] font-medium whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current=page]:text-primary max-xl:max-w-30 max-xl:flex-auto max-xl:py-1.5 max-xl:text-center max-xl:text-[13.5px]/tight xl:px-4 xl:py-2.5 xl:aria-[current=page]:bg-card"
        >
          <svg viewBox="0 0 24 24" aria-hidden className="mx-auto mb-1 size-5.75 fill-none stroke-current stroke-2 xl:hidden" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
          {short
            ? (
                <>
                  <span className="xl:hidden">{short}</span>
                  <span className="max-xl:hidden">{name}</span>
                </>
              )
            : name}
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
          className="rounded-lg px-4.5 py-1.5 whitespace-nowrap text-center font-medium text-muted-foreground hover:text-foreground aria-[current=page]:bg-raised aria-[current=page]:text-primary max-sm:flex-auto max-sm:px-2"
        >
          {name}
        </Link>
      ))}
    </nav>
  )
}
