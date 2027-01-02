import type { ReactNode } from 'react'
import { isCalculated, type Field, type Values } from '@/lib/draft'
import { formatInput, screenNameOf } from '@/lib/format'
import { EVERY_FIELD } from '@/lib/groups'
import { cn } from '@/lib/utils'

/** Every value of a match, in the order of the game's screen. */
export function MatchValues({ values, marked, className, onChoose, onEnter }: {
  values: Values
  /** Outlined, as they ask to be looked at. */
  marked: Field[]
  className: string
  onChoose: (field: Field) => void
  onEnter: (field: Field) => void
}) {
  return (
    <div className={cn('gap-x-6', className)}>
      {EVERY_FIELD.map(({ title, fields }) => (
        <section key={title} className="mb-3">
          <h3 className="mb-1 break-after-avoid font-display text-xl/tight font-bold">{title}</h3>
          {fields.map(field => (
            <ValueLine
              key={field}
              field={field}
              value={values[field]}
              className={cn('rounded-md border border-transparent text-base/5.5', marked.includes(field) && 'border-primary')}
              onChoose={onChoose}
              onEnter={onEnter}
            />
          ))}
        </section>
      ))}
    </div>
  )
}

/** A value with its name. Clicking it is the way to correct it, unless it follows from others. */
export function ValueLine({ field, value, mark, className, children, onChoose, onEnter }: {
  field: Field
  value: string
  /** Before the value. */
  mark?: ReactNode
  className: string
  children?: ReactNode
  /** Without it the value can only be read. */
  onChoose?: (field: Field) => void
  onEnter?: (field: Field) => void
}) {
  const fixed = !onChoose || isCalculated(field)
  const Line = fixed ? 'div' : 'button'
  return (
    <Line
      type={fixed ? undefined : 'button'}
      className={cn('flex w-full justify-between gap-3 px-2 text-left hover:bg-raised', !fixed && 'cursor-pointer', className)}
      onClick={fixed ? undefined : () => onChoose(field)}
      onFocus={() => onEnter?.(field)}
      onMouseEnter={() => onEnter?.(field)}
    >
      <span className="shrink-0 text-muted-foreground">{screenNameOf(field)}</span>
      {' '}
      <span className={cn('min-w-0 text-right wrap-anywhere', ['', '0', '0:00'].includes(value) && 'text-muted-foreground')}>
        {mark}
        {formatInput(field, value)}
      </span>
      {children && ' '}
      {children}
    </Line>
  )
}
