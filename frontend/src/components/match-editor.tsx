'use client'

import type { Match } from '@hell-let-logged/shared'
import { AlertDialog } from 'radix-ui'
import { useState, type FormEvent } from 'react'
import { ApiError } from '@/lib/api'
import { isCalculated, type Field, type Values } from '@/lib/draft'
import { formatCount } from '@/lib/format'
import { EVERY_FIELD } from '@/lib/groups'
import { messageOf } from '@/lib/utils'
import { MatchField } from './match-field'
import { Message } from './message'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { useValidation } from './validation'

/** A recorded match with its values as fields, in the place where they are read. */
export function MatchEditor({ recorded, values, start, onEdit, onSave, onCancel, onDelete }: {
  recorded: Values
  values: Values
  /** Where the cursor starts. */
  start: Field
  onEdit: (field: Field, text: string) => void
  onSave: (match: Match, confirmed: boolean) => Promise<void>
  onCancel: () => void
  onDelete: () => Promise<void>
}) {
  const { errors, validate, forget } = useValidation(values, EVERY_FIELD)
  const [failure, setFailure] = useState<string | null>(null)
  const [question, setQuestion] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const changed = EVERY_FIELD.flatMap(({ fields }) => fields).filter(field => !isCalculated(field) && values[field] !== recorded[field])

  async function submit(event: FormEvent) {
    event.preventDefault()
    setFailure(null)
    const match = validate()
    if (!match) return
    setBusy(true)
    try {
      await onSave(match, question !== null)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'unconfirmed') setQuestion(error.message)
      else setFailure(messageOf(error))
    }
    setBusy(false)
  }

  return (
    <form noValidate onSubmit={event => void submit(event)}>
      <Card className="@container">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h2 className="font-display text-[26px]/[1.1] font-bold">Correct the match</h2>
          <p className="text-base text-muted-foreground">What has no box is calculated from the rest.</p>
        </div>
        <div className="mt-4 gap-x-8 @xl:columns-2 @4xl:columns-3">
          {EVERY_FIELD.map(({ title, fields }) => (
            <section key={title} role="group" aria-label={title} className="mb-4 break-inside-avoid">
              <h3 className="mb-1 break-after-avoid font-display text-xl/tight font-bold">{title}</h3>
              <div className="flex flex-col gap-0.5">
                {fields.map(field => (
                  <MatchField
                    key={field}
                    row
                    field={field}
                    value={values[field]}
                    error={errors[field]}
                    marked={changed.includes(field)}
                    autoFocus={field === start}
                    onEdit={(text) => {
                      forget(field)
                      setQuestion(null)
                      onEdit(field, text)
                    }}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </Card>
      <div className="sticky bottom-0 z-1 flex flex-wrap items-center gap-3 border-t border-border bg-background py-3.5 max-sm:bottom-15">
        <div className="min-w-56 flex-1">
          <Message error={failure} success={failure || question ? null : changed.length ? `${formatCount(changed.length, 'value')} changed` : 'Nothing changed yet'} />
          {question && <p role="alert" className="text-primary">{`${question}. Is it right?`}</p>}
        </div>
        <Button type="submit" disabled={busy || !changed.length}>{question ? 'Save anyway' : 'Save changes'}</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <DeleteButton match={recorded.match} onDelete={onDelete} />
      </div>
    </form>
  )
}

function DeleteButton({ match, onDelete }: { match: string, onDelete: () => Promise<void> }) {
  const [error, setError] = useState<string | null>(null)
  return (
    <AlertDialog.Root onOpenChange={() => setError(null)}>
      <AlertDialog.Trigger asChild><Button variant="secondary">Delete</Button></AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-20 bg-black/60" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-20 flex w-[min(26rem,calc(100vw-2rem))] -translate-1/2 flex-col gap-4 rounded-2xl bg-card p-6">
          <AlertDialog.Title className="font-display text-3xl/none font-bold">{`Delete match ${match}?`}</AlertDialog.Title>
          <AlertDialog.Description className="text-muted-foreground">It cannot be undone.</AlertDialog.Description>
          <Message error={error} />
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => void onDelete().catch((error: unknown) => setError(messageOf(error)))}>Delete the match</Button>
            <AlertDialog.Cancel asChild><Button variant="secondary">Keep it</Button></AlertDialog.Cancel>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
