'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { DropdownMenu } from 'radix-ui'
import { usePlayer } from '@/lib/player'
import { Avatar } from './avatar'
import { CHIP } from './filters'
import { PageBar } from './page-bar'
import { POPUP } from './ui/select'

interface Page {
  href: string
  name: string
  /** Other ways to look at it, each with its address. The first is its own. */
  views?: Page[]
  /** Holds also for every address below its own. */
  below?: true
}

const STATS: Page[] = [
  { href: '/overview', name: 'Overview' },
  { href: '/trends', name: 'Trends' },
  {
    href: '/breakdown/role',
    name: 'Breakdown',
    views: [
      { href: '/breakdown/role', name: 'Role' },
      { href: '/breakdown/map', name: 'Map' },
      { href: '/breakdown/map-and-role', name: 'Map and role' },
      { href: '/breakdown/party', name: 'Party' },
      { href: '/breakdown/type', name: 'Type' },
      { href: '/breakdown/server', name: 'Server' },
    ],
  },
  { href: '/records', name: 'Records' },
  {
    href: '/opponents/players',
    name: 'Opponents',
    views: [
      { href: '/opponents/players', name: 'Players' },
      { href: '/opponents/clans', name: 'Clans' },
    ],
  },
]

/** Each with the path of a drawing 24 by 24. */
const ENTRIES: (Page & { icon: string })[] = [
  { href: '/matches', name: 'Matches', icon: 'M4 6h16M4 12h16M4 18h10' },
  { href: '/overview', name: 'Stats', icon: 'M4 20v-9M10 20V4M16 20v-6M21 20H3', views: STATS },
  { href: '/players', name: 'Players', icon: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20a6.5 6.5 0 0 1 13 0M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8', below: true },
  { href: '/lists', name: 'Lists', icon: 'm4 6 1.5 1.5L8 5M4 13l1.5 1.5L8 12M4 20l1.5 1.5L8 19M12 6h8M12 13h8M12 20h8' },
]

const isAt = (pathname: string | null, { href, views = [], below }: Page): boolean => href === pathname || (below && pathname?.startsWith(`${href}/`)) || views.some(view => isAt(pathname, view))
const current = (pathname: string | null, page: Page) => isAt(pathname, page) ? 'page' : undefined

/** The same pages, of the player whose matches are on screen. */
function useShown(pages: Page[]): Page[] {
  const { at } = usePlayer()
  const shown = (page: Page): Page => ({ ...page, href: at(page.href), views: page.views?.map(shown) })
  return pages.map(shown)
}

/** In the header on a PC, at the bottom of a smaller screen with a drawing above each name. */
export function MainNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Main" className="flex flex-1 gap-1 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:justify-center max-lg:gap-0 max-lg:border-t max-lg:border-border max-lg:bg-background max-lg:px-1 max-lg:py-1.5">
      {ENTRIES.map(({ icon, ...entry }) => (
        <Link
          key={entry.name}
          href={entry.href}
          aria-current={current(pathname, entry)}
          className="rounded-[10px] font-medium whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current=page]:text-primary max-lg:max-w-30 max-lg:flex-auto max-lg:py-1.5 max-lg:text-center max-lg:text-[13.5px]/tight lg:px-4 lg:py-2.5 lg:aria-[current=page]:bg-card"
        >
          <svg viewBox="0 0 24 24" aria-hidden className="mx-auto mb-1 size-5.75 fill-none stroke-current stroke-2 lg:hidden" strokeLinecap="round" strokeLinejoin="round"><path d={icon} /></svg>
          {entry.name}
        </Link>
      ))}
    </nav>
  )
}

/** The name of a page of Stats, and the way to the others: tabs, or on a phone a menu under the name. */
export function StatsTitle({ title }: { title: string }) {
  const pathname = usePathname()
  const pages = useShown(STATS)
  return (
    <h1>
      <span className="max-sm:hidden">{title}</span>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger className="group flex cursor-pointer items-center gap-2.5 sm:hidden">
          {title}
          <img src="/chevron.svg" alt="" className="size-5.5 group-data-[state=open]:rotate-180" />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="start" sideOffset={8} className={`${POPUP} min-w-60 p-2 sm:hidden`}>
            {pages.map(page => (
              <DropdownMenu.Item key={page.name} asChild>
                <Link href={page.href} aria-current={current(pathname, page)} className="block rounded-lg px-3.5 py-2.5 outline-none data-highlighted:bg-border aria-[current=page]:text-primary">{page.name}</Link>
              </DropdownMenu.Item>
            ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </h1>
  )
}

export function StatsTabs() {
  const pathname = usePathname()
  return (
    <nav aria-label="Stats" className="flex gap-1 rounded-xl bg-card p-1 max-sm:hidden">
      {useShown(STATS).map(page => (
        <Link
          key={page.name}
          href={page.href}
          aria-current={current(pathname, page)}
          className="rounded-lg px-4 py-1.5 whitespace-nowrap font-medium text-muted-foreground hover:text-foreground aria-[current=page]:bg-raised aria-[current=page]:text-primary"
        >
          {page.name}
        </Link>
      ))}
    </nav>
  )
}

/** The ways to look at the page, if it has any. */
export function PageViews() {
  const pathname = usePathname()
  const page = useShown(STATS).find(page => page.views && isAt(pathname, page))
  return page && (
    <nav aria-label={page.name} className="flex flex-wrap gap-1.5">
      {page.views?.map(view => <Link key={view.name} href={view.href} aria-current={current(pathname, view)} className={CHIP}>{view.name}</Link>)}
    </nav>
  )
}

/** Below the menu, on every page of another player: whose it is, and their matches and statistics. */
export function PlayerBar() {
  const pathname = usePathname()
  const { name } = usePlayer()
  const pages = useShown(ENTRIES.filter(({ name }) => name === 'Matches' || name === 'Stats'))
  return name && (
    <PageBar
      back={{ to: 'Players', href: '/players' }}
      about={(
        <>
          <Avatar of={name} className="size-8.5 text-base" />
          <span className="truncate font-semibold">{name}</span>
          <span className="shrink-0 text-base text-muted-foreground max-sm:hidden">Read only</span>
        </>
      )}
    >
      <nav aria-label={name} className="flex gap-1 px-0!">
        {pages.map(page => (
          <Link
            key={page.name}
            href={page.href}
            aria-current={current(pathname, page)}
            className="grid place-items-center rounded-lg px-2.5 font-medium text-muted-foreground hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:text-primary sm:px-3.5"
          >
            {page.name}
          </Link>
        ))}
      </nav>
    </PageBar>
  )
}
