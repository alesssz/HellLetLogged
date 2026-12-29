import { CELLS } from './layout'
import { hasInk, valueInk, type Pixels } from './pixels'

/** The rows move by a few pixels from one screenshot to another, all together. */
const MAX_SHIFT = 0.02
/** Half the distance between two rows is 0.02: this falls in the empty space between them. */
const GAP = 0.0145
/** Width at the right end of a column where every value has ink. */
const EDGE = 0.008

const MIN_VALUES = 0.92
const MIN_GAPS = 0.92

/**
 * How far the rows are from their usual place, as a fraction of the height, or
 * null when the image does not show the Personal Stats grid. The grid itself is
 * what identifies the screen: its 52 values, with nothing between them.
 */
export function locateGrid(pixels: Pixels): number | null {
  const { width, height } = pixels
  const known = new Map<string, boolean>()
  const inkAt = (right: number, y: number) => {
    const key = `${right}:${y}`
    let found = known.get(key)
    if (found === undefined) {
      found = false
      for (let x = Math.round((right - EDGE) * width); x <= right * width && !found; x++) {
        found = hasInk(pixels, valueInk, x, y)
      }
      known.set(key, found)
    }
    return found
  }

  const limit = Math.round(MAX_SHIFT * height)
  const gap = Math.round(GAP * height)
  let best = -1
  let matching: number[] = []
  for (let shift = -limit; shift <= limit; shift++) {
    let values = 0
    let gaps = 0
    for (const cell of CELLS) {
      const y = Math.round(cell.middle * height) + shift
      if (inkAt(cell.right, y)) values++
      if (!inkAt(cell.right, y - gap) && !inkAt(cell.right, y + gap)) gaps++
    }
    if (values < CELLS.length * MIN_VALUES || gaps < CELLS.length * MIN_GAPS) continue
    if (values + gaps > best) {
      best = values + gaps
      matching = []
    }
    if (values + gaps === best) matching.push(shift)
  }
  const middle = matching[Math.floor(matching.length / 2)]
  return middle === undefined ? null : middle / height
}
