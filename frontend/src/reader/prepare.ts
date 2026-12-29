import type { GreyImage } from './pixels'
import { glyphStarts, type TextImage } from './value-image'

export interface Recipe {
  /** Height in pixels a digit is brought to. */
  capHeight: number
  /** How many times wider characters become: the game's typeface is very narrow. */
  stretch: number
  /** The space added between characters, as a fraction of a digit's height. */
  spread: number
}

/**
 * No recipe reads everything, but they fail on different values, so a value is
 * read with all of them.
 */
export const RECIPES: Recipe[] = [
  { capHeight: 38, stretch: 1.2, spread: 0.15 },
  { capHeight: 28, stretch: 1.2, spread: 0.15 },
  { capHeight: 38, stretch: 1.2, spread: 0.35 },
  { capHeight: 32, stretch: 1, spread: 0.35 },
  { capHeight: 24, stretch: 1, spread: 0 },
  { capHeight: 40, stretch: 1, spread: 0.15 },
]

const MARGIN = 10

function spreadGlyphs(image: TextImage, spread: number): GreyImage {
  const extra = Math.round(image.capHeight * spread)
  const starts = new Set(glyphStarts(image))
  const columns: number[] = []
  for (let x = 0; x < image.width; x++) {
    // The column before a character is blank: repeating it adds only white.
    if (starts.has(x)) columns.push(...Array<number>(extra).fill(Math.max(0, x - 1)))
    columns.push(x)
  }
  const data = new Uint8Array(columns.length * image.height)
  for (let y = 0; y < image.height; y++) {
    columns.forEach((x, index) => {
      data[y * columns.length + index] = image.data[y * image.width + x] ?? 255
    })
  }
  return { data, width: columns.length, height: image.height }
}

function cubic(distance: number): number {
  const x = Math.abs(distance)
  if (x < 1) return 1.5 * x ** 3 - 2.5 * x ** 2 + 1
  if (x < 2) return -0.5 * x ** 3 + 2.5 * x ** 2 - 4 * x + 2
  return 0
}

/** Pixels of a line that contribute to each pixel of the resized one, with their weights. */
function contributions(from: number, to: number): { index: number, weight: number }[][] {
  const scale = to / from
  const reach = Math.max(1, 1 / scale)
  return Array.from({ length: to }, (_, position) => {
    const centre = (position + 0.5) / scale - 0.5
    const parts: { index: number, weight: number }[] = []
    let total = 0
    for (let n = Math.ceil(centre - 2 * reach); n <= centre + 2 * reach; n++) {
      const weight = cubic((n - centre) / reach)
      if (weight === 0) continue
      parts.push({ index: Math.min(from - 1, Math.max(0, n)), weight })
      total += weight
    }
    return parts.map(({ index, weight }) => ({ index, weight: weight / total }))
  })
}

function resize(image: GreyImage, scale: number, stretch: number): GreyImage {
  const width = Math.max(1, Math.round(image.width * scale * stretch))
  const height = Math.max(1, Math.round(image.height * scale))
  const across = contributions(image.width, width)
  const down = contributions(image.height, height)

  const rows = new Float32Array(width * image.height)
  for (let y = 0; y < image.height; y++) {
    across.forEach((parts, x) => {
      rows[y * width + x] = parts.reduce((sum, { index, weight }) => sum + weight * (image.data[y * image.width + index] ?? 0), 0)
    })
  }
  const data = new Uint8Array(width * height)
  down.forEach((parts, y) => {
    for (let x = 0; x < width; x++) {
      const value = parts.reduce((sum, { index, weight }) => sum + weight * (rows[index * width + x] ?? 0), 0)
      data[y * width + x] = Math.min(255, Math.max(0, Math.round(value)))
    }
  })
  return { data, width, height }
}

/** The image as Tesseract reads it best, in PGM: a format it accepts and that needs no encoder. */
export function prepare(image: TextImage, recipe: Recipe): Uint8Array {
  const resized = resize(spreadGlyphs(image, recipe.spread), recipe.capHeight / image.capHeight, recipe.stretch)
  const width = resized.width + 2 * MARGIN
  const height = resized.height + 2 * MARGIN
  const header = new TextEncoder().encode(`P5\n${width} ${height}\n255\n`)
  const file = new Uint8Array(header.length + width * height).fill(255)
  file.set(header)
  for (let y = 0; y < resized.height; y++) {
    file.set(resized.data.subarray(y * resized.width, (y + 1) * resized.width), header.length + (y + MARGIN) * width + MARGIN)
  }
  return file
}
