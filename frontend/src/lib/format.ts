import { FIELDS, type FieldType } from '@hell-let-logged/shared'
import type { Field } from './draft'

const DEFINITIONS = new Map<string, typeof FIELDS[number]>(FIELDS.map(field => [field.id, field]))

export function typeOf(field: Field): FieldType | undefined {
  return DEFINITIONS.get(field)?.type
}

export function nameOf(field: Field): string {
  return DEFINITIONS.get(field)?.header ?? 'Note'
}

/** Where the game's screen says it in other words than the workbook. */
const NAMES: Partial<Record<Field, string>> = {
  matchTime: 'Match time',
  nemesisKills: 'Times they killed you',
  victimKills: 'Times you killed them',
  vehicleKills: 'Vehicles destroyed',
  atGunsBuilt: 'AT-guns built',
  deploysAtOutpost: 'Deploys at outpost',
}

const UNITS: Partial<Record<FieldType, string>> = { percent: ' (%)', distance: ' (m)' }

export function screenNameOf(field: Field): string {
  return NAMES[field] ?? nameOf(field).replace(/(?<=[ -])[A-Z](?=[a-z])/g, letter => letter.toLowerCase())
}

/** The name of a field in a form, with the unit to type it in. */
export function labelOf(field: Field): string {
  const type = typeOf(field)
  return `${screenNameOf(field)}${(type && UNITS[type]) ?? ''}`
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions = {}): string {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC', ...options })
    .replace(',', '')
}

/** A year, such as `2022`, or a month, such as `2022-08`. */
export function formatPeriod(period: string): string {
  return period.length === 4 ? period : formatDate(`${period}-01`, { day: undefined, month: 'short' })
}

export function formatList(items: string[]): string {
  return new Intl.ListFormat('en-GB').format(items)
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US')
}

export function formatCount(amount: number, one: string, more = `${one}s`): string {
  return `${formatNumber(amount)} ${amount === 1 ? one : more}`
}

function formatDuration(seconds: number): string {
  const parts = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
  return (parts[0] ? parts : parts.slice(1)).map((part, index) => index ? String(part).padStart(2, '0') : part).join(':')
}

/** A value as the game's screen writes it. */
export function formatValue(field: Field, value: string | number | null): string {
  const type = typeOf(field)
  if (value === null) return 'empty'
  if (typeof value === 'string') return type === 'date' ? formatDate(value) : value
  if (field === 'match') return String(value)
  switch (type) {
    case 'duration': return formatDuration(value)
    case 'percent': return `${(value * 100).toFixed(2)}%`
    case 'ratio': return value.toFixed(2)
    case 'distance': return `${formatNumber(value)} m`
    default: return formatNumber(value)
  }
}

/** An average, with decimals where the values have none and are small. */
export function formatAverage(field: Field, value: number): string {
  switch (typeOf(field)) {
    case 'percent': return `${(value * 100).toFixed(1)}%`
    case 'ratio': return formatValue(field, value)
    case 'count': return value && value < 100 ? value.toFixed(value < 1 ? 2 : 1) : formatNumber(Math.round(value))
    default: return formatValue(field, Math.round(value))
  }
}

/** What was typed in a form, as the game's screen writes it. */
export function formatInput(field: Field, input: string): string {
  const value = parseInput(field, input)
  return value === null || Number.isNaN(value) ? '–' : formatValue(field, value)
}

/** A value as a field of a form shows it: bare, and quick to correct. */
export function writeInput(field: Field, value: string | number | null): string {
  if (value === null) return ''
  switch (typeOf(field)) {
    case 'duration': return formatDuration(Number(value))
    case 'percent': return String(Number((Number(value) * 100).toFixed(2)))
    default: return String(value)
  }
}

/** The value of what was typed, null when it is empty, and not a number when it should be one and is not. */
export function parseInput(field: Field, input: string): string | number | null {
  const text = input.trim()
  const type = typeOf(field)
  if (!text) return null
  switch (type) {
    case 'count':
    case 'distance': return Number(text.replace(/,(?=\d{3}\b)/g, ''))
    case 'percent': return Number((Number(text.replace('%', '').replace(',', '.')) / 100).toFixed(4))
    case 'ratio': return Number(text.replace(',', '.'))
    case 'duration':
      return /^(\d+[:.])?\d{1,2}[:.][0-5]\d$/.test(text) ? text.split(/[:.]/).reduce((total, part) => total * 60 + Number(part), 0) : NaN
    case 'result': return text.replace(/^(\d)\D*(\d)$/, '$1-$2')
    default: return text
  }
}
