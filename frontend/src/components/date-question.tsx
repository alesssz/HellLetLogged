import type { SuspiciousDate } from '@hell-let-logged/shared'
import { formatDate, formatList } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Question } from './question'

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
    <Question
      name={`date-${numbers}`}
      title={`When did you play ${matches.length > 1 ? 'matches' : 'match'} ${numbers}?`}
      answers={[
        { title: formatDate(suggested), reason: 'Fits the matches around it', checked: !kept, onChoose: () => onKeep(false) },
        { title: formatDate(written), reason: 'As written in the workbook', checked: kept, onChoose: () => onKeep(true) },
      ]}
    >
      <p>{`The workbook says ${formatDate(written)}, which is out of order. Day and month look swapped.`}</p>
      <ol className="flex text-center text-base">
        {line.map(point => (
          <li key={point.match} className="relative flex-1 px-1.5 not-first:before:absolute not-first:before:top-2 not-first:before:right-[calc(50%+0.75rem)] not-first:before:left-[calc(-50%+0.75rem)] not-first:before:h-0.5 not-first:before:bg-border">
            <span className={cn('mx-auto mb-2 block size-4.5 rounded-full', 'doubtful' in point ? 'bg-primary' : 'bg-input')} />
            {point.match}
            <span className="block text-muted-foreground">{formatDate(point.date)}</span>
          </li>
        ))}
      </ol>
    </Question>
  )
}
