'use client'

import type { Warning } from '@hell-let-logged/shared'
import { useState, type FormEvent, type ReactNode } from 'react'
import type { Field, ReadValues, Values } from '@/lib/draft'
import type { Group } from '@/lib/groups'
import { MatchField } from './match-field'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { useValidation } from './validation'

/** The fields of a new match, and what has to be right before its review. */
export function MatchForm({ values, groups, choices, unlisted, warnings, marked, first, actions, onEdit, onReview, onEnter, onLeave }: {
  values: Values
  groups: Group[]
  choices?: ReadValues['choices']
  unlisted?: ReadValues['unlisted']
  warnings: Warning[]
  /** Fields still to be looked at. */
  marked: Field[]
  /** Where the cursor starts. */
  first?: Field
  actions?: ReactNode
  onEdit: (field: Field, text: string) => void
  onReview: () => void
  onEnter: (field: Field) => void
  onLeave: (field: Field) => void
}) {
  const [start] = useState(first)
  const { errors, validate, forget } = useValidation(values, groups)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (validate()) onReview()
  }

  const fieldsOf = (fields: Field[]) => (
    <div className="grid grid-cols-2 items-start gap-x-4 gap-y-3.5 @2xl:grid-cols-4">
      {fields.map(field => (
        <MatchField
          key={field}
          field={field}
          value={values[field]}
          error={errors[field]}
          marked={marked.includes(field)}
          choices={choices?.[field]}
          unlisted={unlisted?.[field]}
          autoFocus={field === start}
          onEdit={(text) => {
            forget(field)
            onEdit(field, text)
          }}
          onFocus={() => onEnter(field)}
          onBlur={() => onLeave(field)}
        />
      ))}
    </div>
  )

  return (
    <form noValidate onSubmit={submit} className="@container flex flex-col gap-4.5">
      {warnings.map(({ message }) => <p key={message} role="status" className="text-primary">{message}</p>)}
      {groups.filter(({ closed }) => !closed).map(({ title, about, fields }) => (
        <Card key={title} role="group" aria-label={title}>
          <h2 className="font-display text-[26px]/[1.1] font-bold">{title}</h2>
          {about && <p className="text-base text-muted-foreground">{about}</p>}
          <div className="mt-3">{fieldsOf(fields)}</div>
        </Card>
      ))}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" className="flex-1">Review the match</Button>
        {actions}
      </div>
      {groups.filter(({ closed }) => closed).map(({ title, fields }) => (
        <details key={title} open={fields.some(field => field === start)}>
          <summary className="mb-3 cursor-pointer text-muted-foreground">{title}</summary>
          {fieldsOf(fields)}
        </details>
      ))}
    </form>
  )
}
