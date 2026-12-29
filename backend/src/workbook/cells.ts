import { entryOf, type ListEntry, type ListName, type Lists, type StoredField } from '@hell-let-logged/shared'
import type { Cell, CellValue } from 'exceljs'

/** Where the player's workbook keeps the matches; an exported file has the sheet alone. */
export const SHEET = 'HLL Database'
export const TABLE = 'Database'

export interface CellReading {
  value: string | number | null
  /** What the cell says, when the value is a correction of it. */
  corrected?: string
  /** What the cell says, when it is not in the list of the field. */
  unlisted?: { list: ListName, name: string }
}

export function valueOf(cell: Cell): CellValue {
  const { value } = cell
  return typeof value === 'object' && value !== null && 'formula' in value ? value.result ?? null : value
}

export function dateOf(value: CellValue): string | null {
  return value instanceof Date ? value.toISOString().slice(0, 10) : null
}

function round(value: number, decimals: number): number {
  return Number(value.toFixed(decimals))
}

function numberOf(value: CellValue, type: StoredField['type']): number | null {
  // Excel keeps a duration as a time on its day zero.
  if (type === 'duration') return value instanceof Date ? Math.round((value.getTime() - Date.UTC(1899, 11, 30)) / 1000) : null
  if (typeof value !== 'number') return null
  if (type === 'percent') return value <= 1 ? round(value, 4) : null
  if (type === 'ratio') return round(value, 2)
  return Number.isInteger(value) ? value : null
}

/** The value of a field, or an error that says why the cell does not hold one. */
export function readCell(field: StoredField, cell: Cell, lists: Lists): CellReading {
  // Also the text of a link, which Excel makes of a nickname such as `someone.com`.
  const text = cell.text.trim()
  if (!text) {
    if (field.required) throw new Error(`${field.header} is missing`)
    return { value: null }
  }
  const correction = (value: string) => value === text ? { value } : { value, corrected: text }
  switch (field.type) {
    case 'text': return { value: text }
    case 'choice': {
      const entry = entryOf<ListEntry>(lists[field.id], text)
      return entry ? correction(entry.name) : { value: null, unlisted: { list: field.id, name: text } }
    }
    case 'result': {
      const [, own, theirs] = /^([0-5])-+([0-5])$/.exec(text) ?? []
      if (!own || !theirs) break
      return correction(`${own}-${theirs}`)
    }
    case 'date': {
      const date = dateOf(valueOf(cell))
      if (!date) break
      return { value: date }
    }
    default: {
      const number = numberOf(valueOf(cell), field.type)
      if (number === null || number < 0) break
      return { value: number }
    }
  }
  throw new Error(`${field.header}: "${text}" cannot be read`)
}
