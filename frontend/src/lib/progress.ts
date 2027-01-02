import type { ListEntry, Progress, RoleLevel } from '@hell-let-logged/shared'

const DAY = 24 * 60 * 60 * 1000

/** A role, and its level if it has one. */
export type RoleRow = Omit<RoleLevel, 'level'> & { level: number | null }

export const daysTo = (date: string, startedOn: string) => (Date.parse(date) - Date.parse(startedOn)) / DAY

export function hoursADay({ startedOn, hoursPlayed, hoursOn }: Progress): number | null {
  if (!startedOn || !hoursOn || hoursPlayed === null) return null
  const days = daysTo(hoursOn, startedOn)
  return days > 0 ? hoursPlayed / days : null
}

/** Those still offered, and those with a level: the highest first, then the first reached. */
export function roleRows(levels: RoleLevel[], roles: ListEntry[]): RoleRow[] {
  const kept = new Map(levels.map(row => [row.role, row]))
  return roles
    .filter(({ name, hidden }) => !hidden || kept.has(name))
    .map(({ name }) => kept.get(name) ?? { role: name, level: null, reachedOn: null })
    .toSorted((a, b) => (b.level ?? 0) - (a.level ?? 0) || (a.reachedOn ?? '9').localeCompare(b.reachedOn ?? '9'))
}

export function latestStep(levels: RoleLevel[]): RoleLevel | undefined {
  return levels.filter(({ reachedOn }) => reachedOn).toSorted((a, b) => (b.reachedOn ?? '').localeCompare(a.reachedOn ?? ''))[0]
}

/** Null when nothing is typed, and not a number when it is not one. */
export function parseHours(text: string): number | null {
  return text.trim() ? Number(text.replace(/,(?=\d{3}\b)/g, '').replace(',', '.')) : null
}
