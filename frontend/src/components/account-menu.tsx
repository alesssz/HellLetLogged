'use client'

import { DropdownMenu } from 'radix-ui'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from '@/lib/sign-out'
import { Avatar } from './avatar'
import { useSession } from './session'

const PAGES = [
  { href: '/import', name: 'Import', adminOnly: false },
  { href: '/export', name: 'Export', adminOnly: false },
  { href: '/profile', name: 'Profile', adminOnly: false },
  { href: '/allowlist', name: 'Allowlist', adminOnly: true },
] as const

const ITEM = 'block w-full cursor-pointer rounded-lg px-3.5 py-2.5 text-left outline-none data-highlighted:bg-border aria-[current=page]:text-primary'

export function AccountMenu() {
  const { profile } = useSession()
  const pathname = usePathname()
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger aria-label="Account" className="cursor-pointer rounded-full">
        <Avatar of={profile.name} className="border-2 border-border" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="z-10 min-w-52 rounded-xl bg-raised p-2 shadow-2xl shadow-black/60">
          {PAGES.filter(page => profile.isAdmin || !page.adminOnly).map(({ href, name }) => (
            <DropdownMenu.Item key={href} asChild>
              <Link href={href} aria-current={pathname === href ? 'page' : undefined} className={ITEM}>{name}</Link>
            </DropdownMenu.Item>
          ))}
          <DropdownMenu.Item className={ITEM} onSelect={() => void signOut()}>Sign out</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
