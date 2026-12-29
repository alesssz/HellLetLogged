import type { SuspiciousDate } from '@hell-let-logged/shared'
import { formatDate, formatList } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Asks which date is right for matches that share the same doubt, beside the matches played before and after them. */
export function DateQuestion({ doubt: { written, before, after }, matches, suggested, kept, onKeep }: {
  doubt: SuspiciousDate
  matches: number[]
  suggested: string
  kept: boolean
  onKeep: (keep: boolean) => void
}) {
  const numbers = formatList(matches.map(String))
  const line = [before, { match: numbers, date: kept ? written : suggested, doubtful: true }, after].filter(point => point !== null)
  return (
    <fieldset className="flex flex-col gap-5">
      <legend className="mb-3 font-display text-4xl/none font-extrabold text-balance sm:text-5xl/none">
        {`When did you play ${matches.length > 1 ? 'matches' : 'match'} ${numbers}?`}
      </legend>
      <p>{`The workbook says ${formatDate(written)}, which is out of order. Day and month look swapped.`}</p>
      <ol className="flex text-center text-base">
        {line.map(point => (
          <li key={point.match} className="relative flex-1 not-first:before:absolute not-first:before:top-2 not-first:before:right-[calc(50%+0.75rem)] not-first:before:left-[calc(-50%+0.75rem)] not-first:before:h-0.5 not-first:before:bg-border">
            <span className={cn('mx-auto mb-2 block size-4.5 rounded-full', 'doubtful' in point ? 'bg-primary' : 'bg-input')} />
            {point.match}
            <span className="block text-muted-foreground">{formatDate(point.date)}</span>
          </li>
        ))}
      </ol>
      <div className="grid gap-3.5 sm:grid-cols-2">
        {[
          { date: suggested, reason: 'Fits the matches around it', keep: false },
          { date: written, reason: 'As written in the workbook', keep: true },
        ].map(({ date, reason, keep }) => (
          <label key={date} className="relative rounded-2xl border-2 border-border bg-card p-5 hover:border-input has-checked:border-primary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary">
            <input type="radio" name={`date-${numbers}`} className="absolute inset-0 cursor-pointer opacity-0" checked={kept === keep} onChange={() => onKeep(keep)} />
            <span className="mb-1.5 block font-display text-4xl/none font-extrabold">{formatDate(date)}</span>
            <span className="text-muted-foreground">{reason}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
