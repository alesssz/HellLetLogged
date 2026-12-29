/**
 * The lists a match draws from, each named after its field, with the kinds its
 * entries can be of: the landscape that stands for a map, the mode of a type, the
 * side of a party, the category of a role. The entries are in the database.
 */
export const KINDS = {
  map: ['beach', 'bocage', 'bridge', 'desert', 'forest', 'ruins', 'snow', 'steppe'],
  type: ['Warfare', 'Offensive', 'Skirmish'],
  party: ['Allies', 'Axis'],
  role: ['Commander', 'Infantry', 'Artillery', 'Armor', 'Recon'],
} as const

export type ListName = keyof typeof KINDS

export const LIST_NAMES = Object.keys(KINDS) as ListName[]

export interface ListEntry<Kind extends string = string> {
  name: string
  kind: Kind
  /** No longer offered, but kept by the matches that have it. */
  hidden: boolean
}

export type Lists = { [List in ListName]: ListEntry<typeof KINDS[List][number]>[] }

export function kindOf<Kind extends string>(list: ListEntry<Kind>[], name: string): Kind | undefined {
  return list.find(entry => entry.name === name)?.kind
}

const TIME_OF_DAY = / (Day|Night|Dusk|Dawn)$/

export function placeOf(map: string): string {
  return map.replace(TIME_OF_DAY, '')
}

/** Hill 400 has no time of day in its name: it is only played by day. */
export function timeOf(map: string): string {
  return TIME_OF_DAY.exec(map)?.[1] ?? 'Day'
}

function plain(name: string): string {
  return name.normalize('NFD').toUpperCase().replace(/[^A-Z0-9]/g, '')
}

/** The entry of a list that `text` stands for, whatever its case, accents, spaces and punctuation. */
export function entryOf<Entry extends ListEntry>(list: Entry[], text: string): Entry | undefined {
  return list.find(({ name }) => plain(name) === plain(text))
}

function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      const substitution = (previous[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1)
      current.push(Math.min(substitution, (previous[j] ?? 0) + 1, (current[j - 1] ?? 0) + 1))
    }
    previous = current
  }
  return previous[b.length] ?? 0
}

/**
 * The maps a name read from the screen can stand for, one per time of day.
 * One wrong letter in five is tolerated, as the name may be misread.
 */
export function mapsNamed(maps: ListEntry[], name: string): string[] {
  const wanted = plain(name)
  const distances = maps.filter(({ hidden }) => !hidden).map(({ name: map }) => {
    const base = plain(placeOf(map))
    return { map, distance: editDistance(wanted, base), limit: base.length / 5 }
  })
  const closest = Math.min(...distances.map(({ distance }) => distance))
  return distances
    .filter(({ distance, limit }) => distance === closest && distance <= limit)
    .map(({ map }) => map)
}
