import type { Match } from '@hell-let-logged/shared'
import { Accordion } from 'radix-ui'
import { comparableOf, compare, FEW } from '@/lib/comparison'
import type { Field, Values } from '@/lib/draft'
import { formatAverage, formatInput, screenNameOf, typeOf } from '@/lib/format'
import { EVERY_FIELD, type Group } from '@/lib/groups'
import { cn } from '@/lib/utils'
import { Unusual } from './match-comparison'
import { ValueLine } from './match-values'
import { Card } from './ui/card'

/** Every value of a match beside its average, in the sections of the game's screen. Each closed one says what is unusual in it. */
export function MatchSections({ match, values, others, onChoose }: {
  match: Match
  values: Values
  /** Once loaded. */
  others?: Match[]
  onChoose: (field: Field) => void
}) {
  return (
    <Card className="@container sm:p-8">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6">
        <h2 className="font-display text-[26px]/[1.1] font-bold">Every value</h2>
        <p className="text-base text-muted-foreground">▲ ▼ far from your average. Click a value to correct it. A dash was not recorded.</p>
      </div>
      <Accordion.Root type="single" collapsible className="divide-y divide-border border-t border-border">
        {EVERY_FIELD.map(group => <Section key={group.title} {...{ group, match, values, others, onChoose }} />)}
      </Accordion.Root>
    </Card>
  )
}

function Section({ group: { title, fields }, match, values, others, onChoose }: Parameters<typeof MatchSections>[0] & { group: Group }) {
  const lines = fields.map((field) => {
    const id = comparableOf(field)
    return { field, id, comparison: id && others ? compare(match, others, id) : null }
  })
  const unusual = lines.filter(({ comparison }) => comparison?.unusual)
  const compared = lines.some(({ id }) => id)
  const half = Math.ceil(lines.length / 2)

  function summary() {
    if (title === 'Note') return values.note || 'None'
    if (!compared) return 'Date, server, level and match time'
    if (!unusual.length) return lines.some(({ comparison }) => comparison && comparison.matches >= FEW) && 'As usual'
    return (
      <>
        {unusual.slice(0, 2).map(({ field, comparison }, index) => (
          <span key={field}>
            {index > 0 && ', '}
            <Unusual comparison={comparison} />
            {`${screenNameOf(field)} `}
            <span className="text-foreground">{formatInput(field, values[field])}</span>
          </span>
        ))}
        {unusual.length > 2 && ` and ${unusual.length - 2} more`}
      </>
    )
  }

  return (
    <Accordion.Item value={title}>
      <Accordion.Header>
        <Accordion.Trigger className="group grid w-full cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-2 py-4.5 text-left -outline-offset-2 hover:bg-raised @lg:grid-cols-[9.5rem_1fr_auto]">
          <span className="font-display text-2xl/none font-bold">{title}</span>
          <span className="truncate text-base text-muted-foreground group-data-[state=open]:invisible @max-lg:row-start-2 @max-lg:whitespace-normal @max-lg:group-data-[state=open]:hidden">{summary()}</span>
          <img src="/chevron.svg" alt="" className="size-5 group-data-[state=open]:rotate-180" />
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Content className="grid items-start gap-x-14 pb-8 @2xl:grid-cols-2">
        {[lines.slice(0, half), lines.slice(half)].map((column, index) => column.length > 0 && (
          <div key={index} className={cn('divide-y divide-border', index > 0 && '@max-2xl:border-t @max-2xl:border-border')}>
            {compared && (
              <p aria-hidden className={cn('grid grid-cols-[1fr_auto_4.75rem] gap-3 px-2 py-1.5 text-right text-sm text-muted-foreground', index > 0 && '@max-2xl:hidden')}>
                <span className="col-start-2">This match</span>
                <span>Average</span>
              </p>
            )}
            {column.map(({ field, id, comparison }) => (
              <ValueLine
                key={field}
                field={field}
                value={values[field]}
                className={cn('py-1.5 text-[17px]/6.5', compared && typeOf(field) !== 'text' && 'grid grid-cols-[1fr_auto_4.75rem]')}
                mark={<Unusual comparison={comparison} />}
                onChoose={onChoose}
              >
                {id && (
                  <span className="text-right text-base/6.5 text-muted-foreground">
                    <span className="sr-only">average </span>
                    {comparison ? formatAverage(field, comparison.usual) : '–'}
                  </span>
                )}
              </ValueLine>
            ))}
          </div>
        ))}
      </Accordion.Content>
    </Accordion.Item>
  )
}
