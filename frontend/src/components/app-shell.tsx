import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { AccountMenu } from './account-menu'
import { Logo } from './logo'
import { MainNav } from './main-nav'
import { BarPlace } from './page-bar'
import { buttonVariants } from './ui/button'

export function AppShell({ children }: { children: ReactNode }) {
  const [bar, setBar] = useState<HTMLElement | null>(null)
  return (
    <BarPlace value={bar}>
      <div className="sticky top-0 z-10 bg-background">
        <header className="flex items-center gap-3 border-b border-border px-4 py-3 sm:gap-6 sm:px-7">
          <Link href="/" aria-label="Hell Let Logged" className="mr-auto"><Logo /></Link>
          <MainNav />
          <Link href="/matches/new" aria-label="Add matches" className={buttonVariants({ className: 'max-sm:w-11.5 max-sm:px-0' })}>
            <span aria-hidden className="text-2xl/none sm:hidden">+</span>
            <span className="max-sm:hidden">Add matches</span>
          </Link>
          <AccountMenu />
        </header>
        <div ref={setBar} />
      </div>
      <main className="mx-auto w-full max-w-(--page) flex-1 px-4 pt-6 pb-10 sm:px-7 sm:pt-9 sm:pb-16 has-data-full:flex has-data-full:max-w-none has-data-full:flex-col has-data-full:p-0">{children}</main>
    </BarPlace>
  )
}
