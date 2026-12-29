import type { Reading } from '../src/reader/read-text'

export type Expected = Record<string, number | string>

export interface FieldError {
  field: string
  expected: number | string
  read: number | string | null
  /** Not flagged as doubtful: the dangerous kind, as nobody would look at it again. */
  silent: boolean
}

export interface Comparison {
  total: number
  correct: number
  correctButDoubtful: number
  errors: FieldError[]
}

export function compare(readings: Record<string, Reading<number | string> | undefined>, expected: Expected): Comparison {
  const result: Comparison = { total: 0, correct: 0, correctButDoubtful: 0, errors: [] }
  for (const [field, value] of Object.entries(expected)) {
    const reading = readings[field]
    result.total++
    if (reading?.value === value) {
      result.correct++
      if (reading.doubtful) result.correctButDoubtful++
    } else {
      result.errors.push({ field, expected: value, read: reading?.value ?? null, silent: !reading?.doubtful })
    }
  }
  return result
}
