'use client'

import { Popover } from 'radix-ui'
import { useRef, useState, type ComponentProps, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { addDays, addMonths, weeksOf } from '@/lib/calendar'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Labelled, type Labelling } from './labelled'
import { POPUP, TRIGGER } from './select'

const STEPS: Partial<Record<string, (date: string) => string>> = {
  ArrowLeft: date => addDays(date, -1),
  ArrowRight: date => addDays(date, 1),
  ArrowUp: date => addDays(date, -7),
  ArrowDown: date => addDays(date, 7),
  PageUp: date => addMonths(date, -1),
  PageDown: date => addMonths(date, 1),
}

const MOVE = 'grid size-9 cursor-pointer place-items-center rounded-lg pb-1 text-2xl/none text-muted-foreground hover:bg-border hover:text-foreground'

/** A date, chosen from a calendar. */
export function DateField({ id, label, row, hidden, value, className, onChoose, ...props }: Omit<ComponentProps<'button'>, 'value'> & Labelling & {
  value: string
  onChoose: (date: string) => void
}) {
  const today = new Date().toLocaleDateString('sv-SE')
  const [open, setOpen] = useState(false)
  /** The day the keyboard is on: its month is the one in sight. */
  const [day, setDay] = useState(value || today)
  const grid = useRef<HTMLTableElement>(null)
  const focusDay = () => grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()

  function move(event: KeyboardEvent) {
    const step = STEPS[event.key]
    if (!step) return
    event.preventDefault()
    flushSync(() => setDay(step(day)))
    focusDay()
  }

  const arrow = (name: string, sign: string, months: number) =>
    <button type="button" aria-label={name} className={MOVE} onClick={() => setDay(addMonths(day, months))}>{sign}</button>

  return (
    <Labelled id={id} label={label} row={row} hidden={hidden}>
      <Popover.Root
        open={open}
        onOpenChange={(open) => {
          setDay(value || today)
          setOpen(open)
        }}
      >
        <Popover.Trigger id={id} aria-label={`${label}: ${value ? formatDate(value) : 'choose'}`} className={cn(TRIGGER, className)} {...props}>
          {value ? formatDate(value, { month: 'short' }) : 'Choose'}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={6}
            collisionPadding={8}
            aria-label={label}
            className={cn(POPUP, 'p-3')}
            onOpenAutoFocus={(event) => {
              event.preventDefault()
              focusDay()
            }}
          >
            <div className="mb-2 flex items-center">
              {arrow('Year before', '«', -12)}
              {arrow('Month before', '‹', -1)}
              <p aria-live="polite" className="flex-1 text-center font-display text-[23px]/none font-bold">
                {formatDate(day, { day: undefined })}
              </p>
              {arrow('Month after', '›', 1)}
              {arrow('Year after', '»', 12)}
            </div>
            <table ref={grid} role="grid" onKeyDown={move}>
              <thead>
                <tr>
                  {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(name => <th key={name} className="pb-1 text-sm font-normal text-muted-foreground">{name}</th>)}
                </tr>
              </thead>
              <tbody>
                {weeksOf(day).map(week => (
                  <tr key={week[0]}>
                    {week.map(date => (
                      <td key={date} role="gridcell" aria-selected={date === value} className="p-0">
                        <button
                          type="button"
                          tabIndex={date === day ? 0 : -1}
                          aria-label={formatDate(date)}
                          aria-current={date === today ? 'date' : undefined}
                          className={cn(
                            'grid size-10 cursor-pointer place-items-center rounded-lg text-base hover:bg-border aria-[current=date]:underline aria-[current=date]:underline-offset-4',
                            date.slice(0, 7) !== day.slice(0, 7) && 'text-muted-foreground/60',
                            date === value && 'bg-primary font-semibold text-primary-foreground hover:bg-primary',
                          )}
                          onClick={() => {
                            onChoose(date)
                            setOpen(false)
                          }}
                        >
                          {Number(date.slice(8))}
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </Labelled>
  )
}
