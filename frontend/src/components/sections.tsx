import { Accordion } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Card } from './ui/card'

/** Sections that open one at a time. */
export function Sections({ title, about, open, onOpen, children }: {
  title: string
  about: ReactNode
  /** The one open, for a page that remembers it. */
  open?: string
  onOpen?: (title: string) => void
  children: ReactNode
}) {
  return (
    <Card className="@container sm:p-8">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="font-display text-[26px]/[1.1] font-bold">{title}</h2>
        <p className="text-base text-muted-foreground">{about}</p>
      </div>
      <Accordion.Root type="single" collapsible value={open} onValueChange={onOpen} className="divide-y divide-border border-t border-border">{children}</Accordion.Root>
    </Card>
  )
}

/** Closed, it says what matters in it. */
export function Section({ title, summary, children }: { title: string, summary: ReactNode, children: ReactNode }) {
  return (
    <Accordion.Item value={title}>
      <Accordion.Header>
        <Accordion.Trigger className="group grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-2 py-4.5 text-left -outline-offset-2 hover:bg-raised @lg:grid-cols-[9.5rem_1fr_auto]">
          <span className="font-display text-2xl/none font-bold">{title}</span>
          <span className="truncate text-base text-muted-foreground group-data-[state=open]:invisible @max-lg:row-start-2 @max-lg:whitespace-normal @max-lg:group-data-[state=open]:hidden">{summary}</span>
          <img src="/chevron.svg" alt="" className="size-5 group-data-[state=open]:rotate-180" />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Content className="pb-8">{children}</Accordion.Content>
    </Accordion.Item>
  )
}

/** A name with two values. */
export const LINE = 'grid grid-cols-[1fr_auto_4.75rem] gap-3 px-2 py-1.5 text-[17px]/6.5'

/** In two columns where there is room, each with the headings of its two values. */
export function Lines({ headings, children }: { headings: [string, string] | null, children: ReactNode[] }) {
  const half = Math.ceil(children.length / 2)
  return (
    <div className="grid items-start gap-x-14 @2xl:grid-cols-2">
      {[children.slice(0, half), children.slice(half)].map((column, index) => column.length > 0 && (
        <div key={index} className={cn('divide-y divide-border', index > 0 && '@max-2xl:border-t @max-2xl:border-border')}>
          {headings && (
            <p aria-hidden className={cn(LINE, 'text-right text-sm text-muted-foreground', index > 0 && '@max-2xl:hidden')}>
              <span className="col-start-2">{headings[0]}</span>
              <span>{headings[1]}</span>
            </p>
          )}
          {column}
        </div>
      ))}
    </div>
  )
}
