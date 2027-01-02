import { placeOf, type Match } from '@hell-let-logged/shared'
import Link from 'next/link'
import { GROUPINGS, groupsOf } from '@/lib/analysis'
import { formatCount, formatDate, formatNumber, formatValue } from '@/lib/format'
import { openedFrom } from '@/lib/origins'
import { usePlayer } from '@/lib/player'
import { bandOf, DISTANCES_BY, recordsOf, spreadOf, type Best } from '@/lib/records'
import { useView } from '@/lib/views'
import { Either } from './analysis'
import { CHIP } from './filters'
import { TABLE } from './period-table'
import { Section } from './sections'

function shareOf(part: number, whole: number): string {
  const percent = Math.round(100 * part / whole)
  return part && !percent ? '<1%' : `${percent}%`
}

/** How far the longest kills and headshots are, and the longest of each role, party and map. */
export function DistanceSection({ matches }: { matches: Match[] }) {
  const measured = matches.filter(({ longestKill }) => longestKill !== null)
  const first = measured.toSorted((a, b) => a.match - b.match)[0]
  if (!first) return null
  const spread = spreadOf(measured, 'longestKill')
  const most = Math.max(...spread)
  return (
    <Section
      title="Kill distance"
      summary={(
        <>
          {'The longest kill is at '}
          <span className="text-foreground">{bandOf(spread.indexOf(most))}</span>
          {' in '}
          <span className="text-foreground">{shareOf(most, measured.length)}</span>
          {' of the matches'}
        </>
      )}
    >
      <p className="px-2 text-base text-muted-foreground">
        {`The longest of each match, in ${formatCount(measured.length, 'match', 'matches')}${measured.length < matches.length ? `, recorded since ${formatDate(first.date, { month: 'short' })}` : ''}`}
      </p>
      <div className="grid gap-x-14 gap-y-7 px-2 pt-4 pb-7 @2xl:grid-cols-2">
        <Spread title="Longest kill" counts={spread} />
        <Spread title="Longest headshot" counts={spreadOf(measured, 'longestHeadshot')} />
      </div>
      <Longest matches={measured} />
    </Section>
  )
}

function Spread({ title, counts }: { title: string, counts: number[] }) {
  const most = Math.max(...counts)
  const all = counts.reduce((total, count) => total + count, 0)
  return (
    <table className="w-full self-start text-right [&_td]:py-1.5 [&_th]:py-1.5 [&_tr>*:first-child]:text-left">
      <caption className="mb-1 text-left font-display text-[22px]/tight font-bold">{title}</caption>
      <thead className="text-base text-muted-foreground *:*:font-medium">
        <tr>
          <th scope="col">Distance</th>
          <td />
          <th scope="col" colSpan={2}>Matches</th>
        </tr>
      </thead>
      <tbody>
        {counts.map((count, band) => (
          <tr key={band}>
            <th scope="row" className="font-normal whitespace-nowrap">{bandOf(band)}</th>
            <td className="w-full px-3.5"><Bar share={count / most} className="h-4" /></td>
            <td>{formatNumber(count)}</td>
            <td className="min-w-14 text-muted-foreground">{shareOf(count, all)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Bar({ share, className }: { share: number, className: string }) {
  return <div className={className}>{share > 0 && <div className="h-full min-w-0.5 rounded-r bg-primary" style={{ width: `${100 * share}%` }} />}</div>
}

function Longest({ matches }: { matches: Match[] }) {
  const [{ by }, changeRecords] = useView('records')
  const [{ byTime }, change] = useView('analyses')
  const rows = groupsOf(matches, by === 'Map' ? ({ map }) => byTime ? map : placeOf(map) : GROUPINGS[by]).map(([name, played]) => {
    const [kill, headshot] = recordsOf(played, ['longestKill', 'longestHeadshot']).map(({ best }) => best)
    return { name, played, kill, headshot }
  }).toSorted((a, b) => (b.kill?.value ?? 0) - (a.kill?.value ?? 0))
  const longest = rows[0]?.kill?.value ?? 1

  return (
    <div className="-mx-4 border-t border-border pt-6 sm:-mx-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-8">
        <h3 id="longest" className="font-display text-[22px]/tight font-bold">The longest by</h3>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {by === 'Map' && <Either names={['Places', 'Each time of day']} second={byTime} onChoose={byTime => change({ byTime })} />}
          <div role="group" aria-labelledby="longest" className="flex gap-1.5">
            {DISTANCES_BY.map(name => <button key={name} type="button" aria-pressed={name === by} className={CHIP} onClick={() => changeRecords({ by: name })}>{name}</button>)}
          </div>
        </div>
      </div>
      <table className={TABLE}>
        <thead className="text-base text-muted-foreground *:*:font-medium">
          <tr>
            <th scope="col">{by}</th>
            <th scope="col" className="max-sm:hidden">Matches</th>
            <td className="w-full max-sm:hidden" />
            <th scope="col">Kill</th>
            <th scope="col" className="max-sm:hidden">In match</th>
            <th scope="col">Headshot</th>
            <th scope="col" className="max-sm:hidden">In match</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, played, kill, headshot }) => (
            <tr key={name} className="border-t border-border">
              <th scope="row" className="font-display text-[21px]/[1.1] font-bold max-sm:whitespace-normal">{name}</th>
              <td className="max-sm:hidden">{formatNumber(played.length)}</td>
              <td className="max-sm:hidden"><Bar share={(kill?.value ?? 0) / longest} className="h-2" /></td>
              <Reached best={kill} />
              <Reached best={headshot} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Reached({ best }: { best?: Best | null }) {
  const { at } = usePlayer()
  return (
    <>
      <td>{best ? formatValue('longestKill', best.value) : '–'}</td>
      <td className="max-sm:hidden">{best && <Link href={at(openedFrom('records', best.match))} className="text-muted-foreground underline decoration-input underline-offset-4 hover:text-foreground">{best.match.match}</Link>}</td>
    </>
  )
}
