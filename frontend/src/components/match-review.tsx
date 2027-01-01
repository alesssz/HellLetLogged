import type { Warning } from '@hell-let-logged/shared'
import { useState } from 'react'
import type { Field, Values } from '@/lib/draft'
import { formatList, screenNameOf } from '@/lib/format'
import { messageOf } from '@/lib/utils'
import { Landscape } from './landscape'
import { Outcome } from './match-row'
import { MatchValues } from './match-values'
import { Message } from './message'
import { Button } from './ui/button'
import { Card } from './ui/card'

/** The whole match at a glance, before it is saved. */
export function MatchReview({ values, warnings, unseen, saveLabel, onSave, onCorrect, onEnter }: {
  values: Values
  warnings: Warning[]
  /** Doubtful values the player has not looked at. */
  unseen: Field[]
  saveLabel: string
  onSave: () => Promise<void>
  onCorrect: (field: Field | null) => void
  onEnter: (field: Field) => void
}) {
  const [failure, setFailure] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    try {
      await onSave()
    } catch (error) {
      setFailure(messageOf(error))
    }
    setBusy(false)
  }

  return (
    <Card className="@container self-start">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Landscape map={values.map} className="size-14 rounded-[10px]" />
        <h2 className="mr-auto font-display text-[26px]/[1.1] font-bold">{values.map}</h2>
        <Outcome result={values.result} />
      </div>
      {unseen.length > 0 && <p className="mt-4 text-primary">{`Hard to read, and not checked yet: ${formatList(unseen.map(screenNameOf))}`}</p>}
      {warnings.length > 0 && <p role="alert" className="mt-4 text-primary">{`${warnings.map(({ message }) => message).join('. ')}. Is it right?`}</p>}
      <MatchValues
        values={values}
        marked={[...unseen, ...warnings.flatMap(({ fields }) => fields)]}
        className="mt-5 @lg:columns-2 @3xl:columns-3 @min-[56rem]:columns-4"
        onChoose={onCorrect}
        onEnter={onEnter}
      />
      <div className="sticky bottom-0 flex flex-col gap-3 bg-card py-3 max-xl:bottom-17">
        <Message error={failure} />
        <div className="flex flex-wrap gap-3">
          <Button autoFocus disabled={busy} className="flex-1" onClick={() => void save()}>{warnings.length ? 'Save anyway' : saveLabel}</Button>
          <Button variant="secondary" onClick={() => onCorrect(null)}>Go back</Button>
        </div>
      </div>
    </Card>
  )
}
