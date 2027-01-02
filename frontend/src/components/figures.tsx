import type { ReactNode } from 'react'
import { Card } from './ui/card'

/** What matters most, large. */
export function Figures({ figures, children }: {
  figures: { name: string, figure: string, note?: ReactNode }[]
  /** What they come from. */
  children?: ReactNode
}) {
  return (
    <Card className="@container sm:px-8 sm:pt-8 sm:pb-6">
      <div className="grid grid-cols-2 gap-y-4 @lg:grid-cols-5">
        {figures.map(({ name, figure, note }) => (
          <div key={name} className="flex flex-col border-border px-4 @max-lg:nth-[even]:border-l @lg:px-3 @lg:not-first:border-l @lg:first:pl-0 @3xl:px-5.5">
            <dl className="flex flex-1 flex-col justify-between">
              <dt className="text-muted-foreground @max-3xl:text-base/snug">{name}</dt>
              <dd className="font-display text-[54px]/none font-bold @lg:text-[38px]/none @3xl:text-[54px]/none">{figure}</dd>
            </dl>
            {note}
          </div>
        ))}
      </div>
      {children && <div className="mt-6 flex items-center justify-between gap-x-6 border-t border-border pt-4.5 text-base/snug text-muted-foreground sm:mt-7 sm:pt-5">{children}</div>}
    </Card>
  )
}
