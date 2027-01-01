import type { ReactNode } from 'react'
import { Card } from './ui/card'

/** What matters most, large. */
export function Figures({ figures, children }: {
  figures: { name: string, figure: string, note?: ReactNode }[]
  /** What they come from. */
  children?: ReactNode
}) {
  return (
    <Card className="sm:px-8 sm:pt-8 sm:pb-6">
      <div className="grid grid-cols-2 gap-y-4 sm:grid-cols-5">
        {figures.map(({ name, figure, note }) => (
          <div key={name} className="border-border px-4 max-sm:nth-[even]:border-l sm:px-5.5 sm:first:pl-0 sm:not-first:border-l">
            <dl>
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="font-display text-[54px]/none font-bold">{figure}</dd>
            </dl>
            {note}
          </div>
        ))}
      </div>
      {children && <div className="mt-6 flex items-center justify-between gap-x-6 border-t border-border pt-4.5 text-base/snug text-muted-foreground sm:mt-7 sm:pt-5">{children}</div>}
    </Card>
  )
}
