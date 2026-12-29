const DAY = 24 * 60 * 60 * 1000

const write = (time: number) => new Date(time).toISOString().slice(0, 10)

/** Dates are written as in a match, `2026-12-31`. */
export const addDays = (date: string, days: number) => write(Date.parse(date) + days * DAY)

export function addMonths(date: string, months: number): string {
  const [year = 0, month = 0, day = 0] = date.split('-').map(Number)
  const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate()
  return write(Date.UTC(year, month - 1 + months, Math.min(day, last)))
}

/** The weeks of the month of a date, from Monday, with the days of the months beside it that complete them. */
export function weeksOf(date: string): string[][] {
  const first = `${date.slice(0, 7)}-01`
  const next = addMonths(first, 1)
  const weeks: string[][] = []
  for (let monday = addDays(first, -(new Date(first).getUTCDay() + 6) % 7); monday < next; monday = addDays(monday, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, day) => addDays(monday, day)))
  }
  return weeks
}
