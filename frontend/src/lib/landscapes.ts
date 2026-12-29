import { kindOf, placeOf, timeOf, type Lists } from '@hell-let-logged/shared'

/** Every other place of a terrain is mirrored, to tell them apart. */
export function landscapeOf(map: string, maps: Lists['map']): { src: string, mirrored: boolean } {
  const terrain = kindOf(maps, map) ?? 'steppe'
  const places = [...new Set(maps.filter(({ kind }) => kind === terrain).map(({ name }) => placeOf(name)))]
  return { src: `/landscapes/${terrain}-${timeOf(map).toLowerCase()}.svg`, mirrored: places.indexOf(placeOf(map)) % 2 === 1 }
}
