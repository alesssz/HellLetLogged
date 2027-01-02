'use client'

import Link from 'next/link'
import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { usePlayer } from '@/lib/player'
import { cn } from '@/lib/utils'

/** Where the frame of the app keeps the bar: below the menu, in sight while the page scrolls. */
export const BarPlace = createContext<HTMLElement | null>(null)

const BACK = 'cursor-pointer truncate py-1.5 font-medium hover:text-primary'

type Back = { to: string } & ({ href: string } | { onClick: () => void })

/** For a page opened from another: the way back, to the matches unless told otherwise, and what can be done with the page. */
export function PageBar({ back: given, about, busy, children }: {
  back?: Back
  /** What the page is of. It takes the place of the name of the way back on a phone. */
  about?: ReactNode
  busy?: boolean
  children?: ReactNode
}) {
  const place = useContext(BarPlace)
  const { at, worded } = usePlayer()
  const back = given ?? { to: worded('Your matches'), href: at('/matches') }
  const name = (
    <>
      {'← '}
      <span className={cn(about && 'max-sm:sr-only')}>{back.to}</span>
    </>
  )
  return place && createPortal(
    <div className="border-b border-border">
      <div inert={busy} className="mx-auto flex min-h-14 w-full max-w-(--page) items-center justify-between gap-3 px-4 inert:opacity-50 sm:px-7">
        {'href' in back
          ? <Link href={back.href} className={BACK}>{name}</Link>
          : <button type="button" className={BACK} onClick={back.onClick}>{name}</button>}
        {about && <div className="flex min-w-0 flex-1 items-center gap-2.5 border-l border-border pl-3 sm:pl-5">{about}</div>}
        <div className="flex shrink-0 gap-2 *:h-9.5 *:px-3.5">{children}</div>
      </div>
    </div>,
    place,
  )
}
