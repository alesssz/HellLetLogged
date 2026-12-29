import type { ReactNode } from 'react'
import { Card } from './ui/card'

/** A list of things of the same kind: matches, maps, people. */
export function Rows({ children }: { children: ReactNode }) {
  return <Card className="overflow-hidden p-0 sm:p-0"><ul className="divide-y divide-border">{children}</ul></Card>
}

export const ROW = 'flex min-h-20 items-center gap-3 px-3 py-2.5 sm:gap-4.5 sm:pr-5'

export function RowText({ title, children }: { title: string, children?: ReactNode }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="font-display text-[23px]/[1.1] font-bold wrap-anywhere">{title}</p>
      {children && <p className="text-base/snug text-muted-foreground">{children}</p>}
    </div>
  )
}
