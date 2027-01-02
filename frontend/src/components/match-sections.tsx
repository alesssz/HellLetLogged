import type { Match } from '@hell-let-logged/shared'
import { comparableOf, compare, FEW } from '@/lib/comparison'
import type { Field, Values } from '@/lib/draft'
import { formatAverage, formatInput, screenNameOf, typeOf } from '@/lib/format'
import { EVERY_FIELD, type Group } from '@/lib/groups'
import { usePlayer } from '@/lib/player'
import { cn } from '@/lib/utils'
import { Unusual } from './match-comparison'
import { ValueLine } from './match-values'
import { LINE, Lines, Section, Sections } from './sections'

/** Every value of a match beside its average, in the sections of the game's screen. Each closed one says what is unusual in it. */
export function MatchSections({ match, values, others, onChoose }: {
  match: Match
  values: Values
  /** Once loaded. */
  others?: Match[]
  /** For the owner, who alone corrects the values and sees the note. */
  onChoose?: (field: Field) => void
}) {
  const { worded } = usePlayer()
  return (
    <Sections title="Every value" about={`▲ ▼ far from ${worded('your')} average. ${onChoose ? 'Click a value to correct it. ' : ''}A dash was not recorded.`}>
      {EVERY_FIELD.filter(({ title }) => onChoose || title !== 'Note').map(group => <MatchSection key={group.title} {...{ group, match, values, others, onChoose }} />)}
    </Sections>
  )
}

function MatchSection({ group: { title, fields }, match, values, others, onChoose }: Parameters<typeof MatchSections>[0] & { group: Group }) {
  const lines = fields.map((field) => {
    const id = comparableOf(field)
    return { field, id, comparison: id && others ? compare(match, others, id) : null }
  })
  const unusual = lines.filter(({ comparison }) => comparison?.unusual)
  const compared = lines.some(({ id }) => id)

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
    <Section title={title} summary={summary()}>
      <Lines headings={compared ? ['This match', 'Average'] : null}>
        {lines.map(({ field, id, comparison }) => (
          <ValueLine
            key={field}
            field={field}
            value={values[field]}
            className={cn('py-1.5 text-[17px]/6.5', compared && typeOf(field) !== 'text' && LINE)}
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
      </Lines>
    </Section>
  )
}
