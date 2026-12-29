import { fieldsFrom } from '@hell-let-logged/shared'
import { normalise, parseValue } from '../src/reader/formats'
import type { Expected } from './compare'

/** Converts values written as on the screen, which is how they are easiest to check by eye. */
export function parseExpected(written: Record<string, string>): Expected {
  return Object.fromEntries(Object.entries(written).map(([id, text]) => {
    const field = fieldsFrom('screen').find(field => field.id === id)
    if (!field) throw new Error(`${id} is not a field of the screen`)
    if (field.type === 'text') return [id, text]
    const value = parseValue(field.type, text)
    if (value === null || normalise(field.type, text) !== text) {
      throw new Error(`${id}: "${text}" is not written as on the screen`)
    }
    return [id, value]
  }))
}
