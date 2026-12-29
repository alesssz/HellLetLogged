'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const SECTIONS = [{ href: '/matches', name: 'Matches' }, { href: '/lists', name: 'Roles and maps' }] as const

/** In the header on a PC, at the bottom of the screen on a phone. */
export function MainNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Main" className="flex flex-1 gap-1 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:justify-around max-sm:border-t max-sm:border-border max-sm:bg-background max-sm:p-2">
      {SECTIONS.map(({ href, name }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? 'page' : undefined}
          className="rounded-[10px] px-4 py-2.5 font-medium text-muted-foreground hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:text-primary"
        >
          {name}
        </Link>
      ))}
    </nav>
  )
}
