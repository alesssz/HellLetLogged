import { VALUE_HEIGHT, type Area, type Cell } from './layout'
import { hasInk, valueInk, type GreyImage, type Ink, type Pixels } from './pixels'

export interface TextImage extends GreyImage {
  /** Characters counted in the image, whatever they are. */
  glyphs: number
  /** Height in pixels of a digit or a capital letter. */
  capHeight: number
}

interface CutOptions {
  ink: Ink
  /** Both as fractions of the screen's height. */
  capHeight: number
  maxGap: number
}

/** Cuts a line of text aligned to the right of an area, up to the first gap too wide to be a space. */
export function cutText(pixels: Pixels, area: Area, { ink, capHeight, maxGap }: CutOptions): TextImage | null {
  const top = Math.round(area.top * pixels.height)
  const bottom = Math.round(area.bottom * pixels.height)
  const start = Math.round(area.right * pixels.width)
  const end = Math.round(area.left * pixels.width)
  const gapLimit = maxGap * pixels.height

  let left = -1
  let right = -1
  for (let x = start; x >= end; x--) {
    let found = false
    for (let y = top; y <= bottom && !found; y++) found = hasInk(pixels, ink, x, y)
    if (found) {
      if (right < 0) right = x
      left = x
    } else if (right >= 0 && left - x > gapLimit) {
      break
    }
  }
  if (right < 0) return null

  const x0 = Math.max(0, left - 1)
  const x1 = Math.min(pixels.width - 1, right + 1)
  const width = x1 - x0 + 1
  const height = bottom - top + 1
  const data = new Uint8Array(width * height)
  let darkest = 255
  let lightest = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = ((y + top) * pixels.width + x + x0) * 4
      // The stronger of red and green is what yellow, red and white text have in common.
      const grey = 255 - Math.max(pixels.data[index] ?? 0, pixels.data[index + 1] ?? 0)
      data[y * width + x] = grey
      darkest = Math.min(darkest, grey)
      lightest = Math.max(lightest, grey)
    }
  }
  const range = Math.max(1, lightest - darkest)
  // The root lightens what is between two characters that almost touch.
  for (let i = 0; i < data.length; i++) data[i] = Math.round(Math.sqrt(((data[i] ?? 0) - darkest) / range) * 255)

  const image = { data, width, height, capHeight: capHeight * pixels.height }
  return { ...image, glyphs: glyphStarts(image).length }
}

/** The columns where a character begins, after an empty one. */
export function glyphStarts({ data, width, height }: GreyImage): number[] {
  const starts: number[] = []
  let inside = false
  for (let x = 0; x < width; x++) {
    let dark = false
    for (let y = 0; y < height && !dark; y++) dark = (data[y * width + x] ?? 255) < 128
    if (dark && !inside) starts.push(x)
    inside = dark
  }
  return starts
}

/** The lines of text one below the other in an area. */
export function textLines(pixels: Pixels, area: Area, ink: Ink, capHeight: number): Area[] {
  const start = Math.round(area.left * pixels.width)
  const end = Math.round(area.right * pixels.width)
  const lines: Area[] = []
  let top = -1
  for (let y = Math.round(area.top * pixels.height); y <= area.bottom * pixels.height; y++) {
    let found = false
    for (let x = start; x <= end && !found; x++) found = hasInk(pixels, ink, x, y)
    if (found && top < 0) top = y
    if (!found && top >= 0) {
      if (y - top >= pixels.height * capHeight / 2) lines.push({ ...area, top: (top - 2) / pixels.height, bottom: (y + 1) / pixels.height })
      top = -1
    }
  }
  return lines
}

/** Taller than a digit, to fit the brackets of a player's kills. */
const HALF_ROW = 0.0095

export function cutValue(pixels: Pixels, cell: Cell, shift: number): TextImage | null {
  const middle = cell.middle + shift
  return cutText(
    pixels,
    { left: cell.left, right: cell.right + 0.001, top: middle - HALF_ROW, bottom: middle + HALF_ROW },
    { ink: valueInk, capHeight: VALUE_HEIGHT, maxGap: cell.type === 'player' ? 0.025 : 0.012 },
  )
}
