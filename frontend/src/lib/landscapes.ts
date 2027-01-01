import { placeOf, timeOf, type Lists } from '@hell-let-logged/shared'

/** Of a map, or of a place at any time of day. Every other place of a terrain is mirrored, to tell them apart. */
export function landscapeOf(map: string, maps: Lists['map']): { src: string, mirrored: boolean } {
  const { name, kind: terrain } = maps.find(({ name }) => name === map)
    ?? maps.find(({ name }) => name === `${map} Day`)
    ?? maps.find(({ name }) => placeOf(name) === map)
    ?? { name: map, kind: 'steppe' }
  const places = [...new Set(maps.filter(({ kind }) => kind === terrain).map(({ name }) => placeOf(name)))]
  return { src: `/landscapes/${terrain}-${timeOf(name).toLowerCase()}.svg`, mirrored: places.indexOf(placeOf(name)) % 2 === 1 }
}
