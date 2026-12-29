import type { DatedMatch, SuspiciousDate } from '@hell-let-logged/shared'

/** The positions of the longest run of dates already in order: the others are the ones out of place. */
function inOrder(dates: string[]): number[] {
  const previous: number[] = []
  // For each length, where the run of that length with the earliest end stops.
  const ends: number[] = []
  dates.forEach((date, index) => {
    const longer = ends.findIndex(end => (dates[end] ?? '') > date)
    const length = longer < 0 ? ends.length : longer
    previous[index] = ends[length - 1] ?? -1
    ends[length] = index
  })
  const run: number[] = []
  for (let index = ends.at(-1) ?? -1; index >= 0; index = previous[index] ?? -1) run.unshift(index)
  return run
}

function swapDayAndMonth(date: string): string | null {
  const [year, month, day] = date.split('-')
  return Number(day) <= 12 ? `${year}-${day}-${month}` : null
}

/** Matches are numbered as they are played, so their dates can only go forward. */
export function suspiciousDates(matches: DatedMatch[]): SuspiciousDate[] {
  const sorted = matches.map(({ match, date }) => ({ match, date })).toSorted((a, b) => a.match - b.match)
  const right = new Set(inOrder(sorted.map(({ date }) => date)))
  return sorted.flatMap(({ match, date }, index) => {
    if (right.has(index)) return []
    const swapped = swapDayAndMonth(date)
    const before = sorted.findLast((_, other) => other < index && right.has(other)) ?? null
    const after = sorted.find((_, other) => other > index && right.has(other)) ?? null
    const fits = swapped && (before?.date ?? '') <= swapped && swapped <= (after?.date ?? '9999')
    return { match, written: date, suggested: fits ? swapped : null, before, after }
  })
}
