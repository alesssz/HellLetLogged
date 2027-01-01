import { usualOf, type Comparable, type Match } from '@hell-let-logged/shared'
import { figuresIn, formatTotal, formatUsual } from '@/lib/analysis'
import { figureNameOf } from '@/lib/comparison'
import { formatCount } from '@/lib/format'
import { EVERY_FIELD } from '@/lib/groups'
import { LINE, Lines, Section, Sections } from './sections'

/** What matters in each section of the game's screen. Those without it describe a match, and have no figures. */
const MAIN: Record<string, Comparable[]> = {
  Combat: ['accuracy', 'averageLife', 'headshots'],
  Weapons: ['shotsFired', 'grenadeKills'],
  Support: ['structuresBuilt', 'structuresDestroyed'],
  Deployment: ['deploysAtGarrison', 'deploysAtOutpost'],
  Scores: ['totalScore', 'matchTime'],
}

/** Totals and averages of every value, in the sections of the game's screen. */
export function EveryFigure({ matches }: { matches: Match[] }) {
  return (
    <Sections title="Every figure" about={formatCount(matches.length, 'match', 'matches')}>
      {EVERY_FIELD.flatMap(({ title, fields }) => {
        const main = MAIN[title]
        return main
          ? (
              <Section
                key={title}
                title={title}
                summary={main.map((id, index) => (
                  <span key={id}>
                    {`${index ? ', ' : ''}${figureNameOf(id)} `}
                    <span className="text-foreground">{formatTotal(matches, id) ?? formatUsual(matches, id)}</span>
                  </span>
                ))}
              >
                <Lines headings={['Total', 'A match']}>
                  {figuresIn(fields).map(id => <Figure key={id} id={id} matches={matches} />)}
                </Lines>
              </Section>
            )
          : []
      })}
    </Sections>
  )
}

function Figure({ id, matches }: { id: Comparable, matches: Match[] }) {
  const { matches: covered } = usualOf(matches, id)
  return (
    <p className={LINE}>
      <span>
        <span className="text-muted-foreground">{figureNameOf(id)}</span>
        {covered < matches.length && <span className="block text-sm text-muted-foreground">{covered ? `from ${formatCount(covered, 'match', 'matches')}` : 'not recorded'}</span>}
      </span>
      <span className="text-right">{formatTotal(matches, id)}</span>
      <span className="text-right">{formatUsual(matches, id)}</span>
    </p>
  )
}
