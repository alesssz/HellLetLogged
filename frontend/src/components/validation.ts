import { useState } from 'react'
import { matchFrom, type Field, type Values } from '@/lib/draft'
import type { Group } from '@/lib/groups'
import { useSession } from './session'

function show(field: Field) {
  const input = document.getElementById(field)
  input?.closest('details')?.setAttribute('open', '')
  input?.focus()
}

/** The errors in the fields of a match, from the first time it is validated. */
export function useValidation(values: Values, groups: Group[]) {
  const { lists } = useSession()
  const [errors, setErrors] = useState<Partial<Values>>({})

  /** The match, or nothing after showing what is wrong. */
  function validate() {
    const { data, errors } = matchFrom(values, lists)
    setErrors(errors)
    const wrong = groups.flatMap(({ fields }) => fields).find(field => errors[field])
    if (wrong) show(wrong)
    return data
  }

  return { errors, validate, forget: (field: Field) => setErrors({ ...errors, [field]: undefined }) }
}
