import { RECIPES, prepare } from './prepare'
import { settle, type Settled } from './settle'
import type { TextImage } from './value-image'

export interface Recognised {
  text: string
  /** From 0 to 100. */
  confidence: number
}

/** Reads one line of text from an image file. */
export type Recognise = (image: Uint8Array) => Promise<Recognised>

export interface Reading<Value> {
  /** Null when nothing could be read: never zero. */
  value: Value | null
  /** From 0 to 1. */
  confidence: number
  /** To be highlighted, for the player to check. */
  doubtful: boolean
}

const MIN_CONFIDENCE = 50
const MIN_AGREEMENT = 0.65

export function nothing<Value>(): Reading<Value> {
  return { value: null, confidence: 0, doubtful: true }
}

export function toReading<Value>(settled: Settled | null, parse: (text: string) => Value | null): Reading<Value> {
  const value = settled && parse(settled.text)
  if (!settled || value === null) return nothing()
  return { value, confidence: settled.confidence, doubtful: settled.confidence < MIN_AGREEMENT }
}

/**
 * Reads the text with every recipe, keeping what `accept` makes of each attempt.
 * Stopping when the first ones agree would be faster, but they can share a mistake.
 */
export async function attempt(image: TextImage, recognise: Recognise, accept: (text: string) => string | null): Promise<(string | null)[]> {
  const readings: (string | null)[] = []
  for (const recipe of RECIPES) {
    const { text, confidence } = await recognise(prepare(image, recipe))
    readings.push(confidence < MIN_CONFIDENCE ? null : accept(text.trim()))
  }
  return readings
}

export async function readText<Value>(
  image: TextImage | null,
  recognise: Recognise,
  accept: (text: string) => string | null,
  parse: (text: string) => Value | null,
): Promise<Reading<Value>> {
  if (!image) return nothing()
  return toReading(settle(await attempt(image, recognise, accept), image.glyphs), parse)
}
