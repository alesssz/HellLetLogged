import { KINDS, placeOf, type ListEntry, type ListName } from '@hell-let-logged/shared'
import { isCalculated, type Field } from '@/lib/draft'
import { formatInput, labelOf, screenNameOf, typeOf } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useSession } from './session'
import { DateField } from './ui/date-field'
import { Label } from './ui/label'
import { Labelled } from './ui/labelled'
import { Select } from './ui/select'
import { TextField } from './ui/text-field'

/** Room for a name in a `row`. */
const WIDE = 'w-46 text-left'
const EXAMPLES = { result: '3-2', duration: '0:00' }

/** One field of a match, with the right way to fill it in. */
export function MatchField({ field, value, error, marked, row, choices = [], unlisted, onEdit, ...events }: {
  field: Field
  value: string
  error?: string
  /** Outlined, as it asks to be looked at. */
  marked: boolean
  /** One line, for a list of many fields. */
  row?: boolean
  /** The likely answers, put before the others. */
  choices?: string[]
  /** What the screenshot says, when the list does not have it. */
  unlisted?: string
  autoFocus: boolean
  onEdit: (text: string) => void
  onFocus?: () => void
  onBlur?: () => void
}) {
  const { lists, profile } = useSession()
  const type = typeOf(field)
  const props = {
    ...events,
    'id': field,
    'label': labelOf(field),
    value,
    'aria-invalid': Boolean(error),
    'aria-describedby': error && `${field}-error`,
    'className': cn(row && 'h-8 w-28 scroll-mt-40 scroll-mb-28 rounded-lg px-2 text-right text-base', marked && 'border-primary', error && 'border-destructive'),
  }
  const edit = ({ target }: { target: { value: string } }) => onEdit(target.value)

  function input() {
    if (isCalculated(field)) {
      return (
        <Labelled id={field} label={screenNameOf(field)} row={row}>
          <output id={field} className={cn('flex h-11.5 items-center', row && 'h-6 px-2 text-base')}>{formatInput(field, value)}</output>
        </Labelled>
      )
    }
    if (field in KINDS) {
      const prompts: Partial<Record<Field, string>> = { map: `${placeOf(choices[0] ?? '')}: what time?`, type: 'Who attacks?' }
      const prompt = choices.length > 1 ? prompts[field] : undefined
      const entries: ListEntry[] = lists[field as ListName]
      const offered = entries.filter(({ name, hidden }) => !hidden || name === value).map(({ name }) => name)
      const options = new Set([...choices, ...offered])
      return <Select {...props} row={row} className={cn(props.className, row && WIDE)} empty={prompt ?? 'Choose'} options={[...options]} onChoose={onEdit} />
    }
    if (type === 'date') return <DateField {...props} row={row} className={cn(props.className, row && WIDE)} onChoose={onEdit} />
    if (field === 'note') {
      const { label, className, ...rest } = props
      return (
        <>
          <Label htmlFor={field} className="sr-only">{label}</Label>
          <textarea rows={3} placeholder="How did it go?" className={cn('w-full rounded-[10px] border border-input bg-background px-3 py-2', className)} onChange={edit} {...rest} />
        </>
      )
    }
    return (
      <TextField
        {...props}
        row={row}
        className={cn(props.className, row && type === 'text' && WIDE)}
        inputMode={type === 'count' || type === 'distance' ? 'numeric' : type === 'percent' || type === 'ratio' ? 'decimal' : undefined}
        placeholder={EXAMPLES[type as keyof typeof EXAMPLES]}
        autoComplete="off"
        onChange={edit}
      />
    )
  }

  return (
    <div className={cn('min-w-0', field === 'note' && 'col-span-full')}>
      {input()}
      {unlisted && !value && (
        <p className="mt-1 text-base/tight text-muted-foreground">
          {`The screenshot says “${unlisted}”, which is not in the list. `}
          {profile.isAdmin ? <a href="/lists" target="_blank" className="text-primary underline">Add it</a> : 'The administrator can add it.'}
        </p>
      )}
      {error && <p id={`${field}-error`} className="mt-1 text-base/tight text-destructive">{error}</p>}
    </div>
  )
}
