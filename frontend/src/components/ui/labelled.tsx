import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Label } from './label'

export interface Labelling {
  id: string
  label: string
  /** The label on the left, for a list of many fields. */
  row?: boolean
  /** The label only for who cannot see what is around it. */
  hidden?: boolean
}

/** A control under its label. */
export function Labelled({ id, label, row, hidden, children }: Labelling & { children: ReactNode }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', row && 'flex-row items-center justify-between gap-3')}>
      <Label htmlFor={id} className={cn(hidden && 'sr-only')}>{label}</Label>
      {children}
    </div>
  )
}
