/** The database's name for a field: `infantryKills` is `infantry_kills`. */
export function columnOf(field: string): string {
  return field.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)
}
