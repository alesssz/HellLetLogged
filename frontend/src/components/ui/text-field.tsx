import type { ComponentProps } from 'react'
import { Input } from './input'
import { Labelled, type Labelling } from './labelled'

export function TextField({ id, label, row, ...props }: ComponentProps<'input'> & Labelling) {
  return <Labelled id={id} label={label} row={row}><Input id={id} {...props} /></Labelled>
}
