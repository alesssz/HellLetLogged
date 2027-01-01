'use client'

import Link from 'next/link'
import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** Where the frame of the app keeps the bar: below the menu, in sight while the page scrolls. */
export const BarPlace = createContext<HTMLElement | null>(null)

const BACK = 'cursor-pointer py-1.5 font-medium hover:text-primary'

type Back = { to: string } & ({ href: string } | { onClick: () => void })

/** For a page opened from another: the way back, to the matches unless told otherwise, and what can be done with the page. */
export function PageBar({ back = { to: 'Your matches', href: '/matches' }, busy, children }: { back?: Back, busy?: boolean, children?: ReactNode }) {
  const place = useContext(BarPlace)
  return place && createPortal(
    <div className="border-b border-border">
      <div inert={busy} className="mx-auto flex min-h-14 w-full max-w-(--page) items-center justify-between gap-3 px-4 inert:opacity-50 sm:px-7">
        {'href' in back
          ? <Link href={back.href} className={BACK}>{`← ${back.to}`}</Link>
          : <button type="button" className={BACK} onClick={back.onClick}>{`← ${back.to}`}</button>}
        <div className="flex gap-2 *:h-9.5 *:px-3.5">{children}</div>
      </div>
    </div>,
    place,
  )
}
