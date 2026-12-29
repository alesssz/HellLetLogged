import { CELLS, EXPERIENCE_TITLE_AREA, LEVEL_AREA, ROLES_AREA, ROLE_VALUES, ROW_STRIP, SCORE_AREA, SCORE_COLUMNS, SIDE_AREA, TITLE_AREA } from '../../src/reader/layout'
import type { Pixels } from '../../src/reader/pixels'

const YELLOW = [223, 208, 123] as const
const WHITE = [230, 230, 230] as const

/** Characters drawn for each type of cell; `fakeText` turns the number back into a text. */
const GLYPHS = { count: 1, distance: 3, ratio: 4, duration: 5, percent: 6, player: 7 }
const TEXTS: Record<number, string> = { 1: '7', 3: '12M', 4: '4.75', 5: '19:11', 6: '10.50%', 7: 'Vera (9)' }

export function blankScreen(width = 1920, height = 1080): Pixels {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < data.length; i += 4) data.set([18, 20, 22, 255], i)
  return { data, width, height }
}

function drawGlyphs(pixels: Pixels, count: number, right: number, middle: number, colour: readonly number[], glyphHeight = 0.012) {
  const unit = pixels.height / 1080
  const glyph = Math.round(6 * unit)
  const step = glyph + Math.round(3 * unit)
  const half = Math.round(pixels.height * glyphHeight / 2)
  for (let n = 0; n < count; n++) {
    const end = Math.round(right) - n * step
    for (let y = Math.round(middle) - half; y <= Math.round(middle) + half; y++) {
      for (let x = end - glyph; x < end; x++) pixels.data.set(colour, (y * pixels.width + x) * 4)
    }
  }
}

/** An invented Personal Stats screen, with blocks in place of characters. */
export function drawStats(pixels: Pixels, shift = 0, hidden: string[] = []): Pixels {
  for (const cell of CELLS.filter(({ id }) => !hidden.includes(id))) {
    drawGlyphs(pixels, GLYPHS[cell.type], cell.right * pixels.width, (cell.middle + shift) * pixels.height, YELLOW)
  }
  return pixels
}

/** The side on the left has six blocks, the score three. */
export function drawHeader(pixels: Pixels, lines: number[]): Pixels {
  const middle = (SCORE_AREA.top + SCORE_AREA.bottom) / 2 * pixels.height
  drawGlyphs(pixels, 3, pixels.width / 2 + 14, middle, YELLOW, 0.03)
  drawGlyphs(pixels, 6, SIDE_AREA.right * pixels.width - 4, (SIDE_AREA.top + SIDE_AREA.bottom) / 2 * pixels.height, WHITE, 0.03)
  lines.forEach((count, index) => {
    drawGlyphs(pixels, count, TITLE_AREA.right * pixels.width - 2, (0.017 + index * 0.0175) * pixels.height, WHITE, 0.009)
  })
  return pixels
}

/** Bands of a scoreboard, from the top: `row` is anyone's, `own` the player's. */
export function drawScoreboard(pixels: Pixels, bands: ('header' | 'row' | 'own')[]): Pixels {
  const greys = { header: 22, row: 47, own: 77 }
  const height = 0.032 * pixels.height
  bands.forEach((band, index) => {
    const top = Math.round((ROW_STRIP.top + 0.01) * pixels.height + index * height)
    for (let y = top; y < top + Math.round(height); y++) {
      pixels.data.fill(greys[band], (y * pixels.width + Math.round(0.02 * pixels.width)) * 4, (y * pixels.width + Math.round(0.49 * pixels.width)) * 4)
    }
    if (band === 'row') return
    const count = band === 'own' ? 1 : 2
    for (const { right } of SCORE_COLUMNS) drawGlyphs(pixels, count, (right - 0.012) * pixels.width, top + height / 2, WHITE)
  })
  return pixels
}

/** Each role has as many blocks as asked, and an experience of one. */
export function drawExperience(pixels: Pixels, roles: number[]): Pixels {
  const middleOf = ({ top, bottom }: { top: number, bottom: number }) => (top + bottom) / 2 * pixels.height
  drawGlyphs(pixels, 7, (EXPERIENCE_TITLE_AREA.right - 0.01) * pixels.width, middleOf(EXPERIENCE_TITLE_AREA), WHITE, 0.0165)
  drawGlyphs(pixels, 3, (LEVEL_AREA.right - 0.01) * pixels.width, middleOf(LEVEL_AREA), YELLOW, 0.035)
  roles.forEach((count, index) => {
    const middle = (ROLES_AREA.top + 0.04 + index * 0.05) * pixels.height
    drawGlyphs(pixels, count, (ROLES_AREA.right - 0.01) * pixels.width, middle, WHITE)
    drawGlyphs(pixels, 1, (ROLE_VALUES.right - 0.005) * pixels.width, middle, YELLOW)
  })
  return pixels
}

/** Counts the characters in a prepared image, as the drawn blocks hold no text to read. */
export function countGlyphs(pgm: Uint8Array): number {
  const [, width = 0, height = 0] = /^P5\n(\d+) (\d+)\n255\n/.exec(new TextDecoder('latin1').decode(pgm.slice(0, 30)))?.map(Number) ?? []
  const body = pgm.subarray(pgm.length - width * height)
  let count = 0
  let inside = false
  for (let x = 0; x < width; x++) {
    let dark = false
    for (let y = 0; y < height; y++) dark ||= (body[y * width + x] ?? 255) < 128
    if (dark && !inside) count++
    inside = dark
  }
  return count
}

export function fakeText(pgm: Uint8Array): string {
  return TEXTS[countGlyphs(pgm)] ?? ''
}
