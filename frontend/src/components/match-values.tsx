import { isCalculated, type Field, type Values } from '@/lib/draft'
import { formatInput, screenNameOf } from '@/lib/format'
import { EVERY_FIELD } from '@/lib/groups'
import { cn } from '@/lib/utils'

/** Every value of a match, in the order of the game's screen. Clicking one is the way to correct it. */
export function MatchValues({ values, marked = [], className, onChoose, onEnter }: {
  values: Values
  /** Outlined, as they ask to be looked at. */
  marked?: Field[]
  className: string
  onChoose: (field: Field) => void
  onEnter?: (field: Field) => void
}) {
  return (
    <div className={cn('gap-x-6', className)}>
      {EVERY_FIELD.map(({ title, fields }) => (
        <section key={title} className="mb-3">
          <h3 className="mb-1 break-after-avoid font-display text-xl/tight font-bold">{title}</h3>
          {fields.map((field) => {
            const calculated = isCalculated(field)
            const Line = calculated ? 'div' : 'button'
            return (
              <Line
                key={field}
                type={calculated ? undefined : 'button'}
                className={cn(
                  'flex w-full justify-between gap-3 rounded-md border border-transparent px-2 text-left text-base/5.5 hover:bg-raised',
                  !calculated && 'cursor-pointer',
                  marked.includes(field) && 'border-primary',
                )}
                onClick={calculated ? undefined : () => onChoose(field)}
                onFocus={() => onEnter?.(field)}
                onMouseEnter={() => onEnter?.(field)}
              >
                <span className="shrink-0 text-muted-foreground">{screenNameOf(field)}</span>
                {' '}
                <span className={cn('min-w-0 text-right wrap-anywhere', ['', '0', '0:00'].includes(values[field]) && 'text-muted-foreground')}>
                  {formatInput(field, values[field])}
                </span>
              </Line>
            )
          })}
        </section>
      ))}
    </div>
  )
}
