import type { NumberClash, PlayedMatch } from '@hell-let-logged/shared'
import { formatCount, formatDate, formatList } from '@/lib/format'
import { Question } from './question'

const describe = ({ map, result, date }: PlayedMatch) => `${map}, ${result}, ${formatDate(date)}`

/** Asks what to do with the matches recorded in the app under numbers that the workbook gives to others. */
export function ClashQuestion({ clashes, moving, onMove }: { clashes: NumberClash[], moving: boolean, onMove: (moving: boolean) => void }) {
  const [first] = clashes
  const single = clashes.length === 1
  const numbers = formatList(clashes.map(({ moveTo }) => String(moveTo)))
  return (
    <Question
      name="clashes"
      title={single ? `Match ${first?.here.match} is two different matches` : `${formatCount(clashes.length, 'number')} used by two different matches`}
      answers={[
        {
          title: 'Keep both', checked: moving, onChoose: () => onMove(true),
          reason: single ? `The one in the app becomes match ${numbers}` : `Those in the app become matches ${numbers}`,
        },
        {
          title: 'Leave out', checked: !moving, onChoose: () => onMove(false),
          reason: single ? 'The one in the workbook is not imported' : 'Those in the workbook are not imported',
        },
      ]}
    >
      <ul className="flex flex-col gap-4">
        {clashes.map(({ here, file }) => (
          <li key={here.match} className="grid gap-x-4 gap-y-1 sm:grid-cols-[8rem_1fr]">
            {!single && <span className="col-span-full">{`Match ${here.match}`}</span>}
            <span className="text-muted-foreground">In the app</span>
            <span>{describe(here)}</span>
            <span className="text-muted-foreground">In the workbook</span>
            <span>{describe(file)}</span>
          </li>
        ))}
      </ul>
    </Question>
  )
}
