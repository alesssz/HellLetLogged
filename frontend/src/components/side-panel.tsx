import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { PageTabs } from './main-nav'

/** What a line of the panel looks like, and its name. */
export const PANEL_LINE = 'group flex h-13.5 cursor-pointer items-center gap-3 rounded-lg px-2.5 -outline-offset-2 hover:bg-raised'
export const PANEL_NAME = 'font-display text-[23px]/none font-bold'

/** A page with a panel beside its content on a PC, both below the title and the tabs of its entry. The content stays in the same column as on every other page. */
export function SidePanel({ title, label, panel, className, children }: { title: ReactNode, label: string, panel: ReactNode, className?: string, children: ReactNode }) {
  return (
    <div data-wide className="grid grid-cols-1 gap-x-8 gap-y-5.5 lg:grid-cols-[minmax(19.5rem,1fr)_minmax(0,62.5rem)_minmax(0,1fr)]">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 lg:col-start-2">
        {title}
        <PageTabs />
      </div>
      <aside aria-label={label} className={cn('rounded-2xl bg-card p-2 lg:sticky lg:top-24 lg:col-start-1 lg:flex lg:max-h-[calc(100dvh-12.5rem)] lg:w-78 lg:flex-col lg:self-start lg:justify-self-end', className)}>
        {panel}
      </aside>
      <div className="flex min-w-0 flex-col gap-5.5">{children}</div>
    </div>
  )
}
