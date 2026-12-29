import { normalise, parseValue } from './formats'
import { readHeader, type Header } from './header'
import { ROW_STRIP, SCORE_COLUMNS, VALUE_HEIGHT, type Area } from './layout'
import { brightInk, type Pixels } from './pixels'
import { nothing, readText, type Reading, type Recognise } from './read-text'
import { cutText } from './value-image'

type ScoreField = typeof SCORE_COLUMNS[number]['id'] | 'squadScore'

export interface ScoreboardReading {
  screen: 'scoreboard'
  scores: Record<ScoreField, Reading<number>>
  /** Where they are, as the player's row can be anywhere. */
  areas: Partial<Record<string, Area>>
  header: Header
}

/** How bright each line of the strip is. */
function shades({ data, width, height }: Pixels): number[] {
  const left = Math.round(ROW_STRIP.left * width)
  const right = Math.round(ROW_STRIP.right * width)
  const top = Math.round(ROW_STRIP.top * height)
  return Array.from({ length: Math.round(ROW_STRIP.bottom * height) - top }, (_, line) => {
    let sum = 0
    for (let x = left; x < right; x++) {
      const index = ((top + line) * width + x) * 4
      sum += Math.max(data[index] ?? 0, data[index + 1] ?? 0, data[index + 2] ?? 0)
    }
    return sum / (right - left)
  })
}

/** The bands as tall as a row where `test` holds, less the lines at their edges. One cut by the scrolling is too short. */
function bands(lines: number[], screenHeight: number, test: (shade: number) => boolean): Area[] {
  const found: Area[] = []
  let start = -1
  for (const [line, shade] of [...lines, NaN].entries()) {
    if (test(shade)) {
      if (start < 0) start = line
    } else if (start >= 0) {
      const height = (line - start) / screenHeight
      const top = ROW_STRIP.top + start / screenHeight
      if (height > 0.022 && height < 0.04) found.push({ left: 0.02, right: 0.4238, top: top + 0.004, bottom: top + height - 0.004 })
      start = -1
    }
  }
  return found
}

/**
 * Reads the scores of the player and of their squad, or returns null when the image does not show them.
 * The player's row is the only one lit up, and the header of a squad is darker than its players.
 */
export async function readScoreboard(pixels: Pixels, recognise: Recognise): Promise<ScoreboardReading | null> {
  const lines = shades(pixels)
  const row = lines.toSorted((a, b) => a - b)[Math.floor(lines.length * 0.9)] ?? 0
  const [own, ...others] = bands(lines, pixels.height, shade => shade > row * 1.3)
  if (!own || others.length) return null
  const squad = bands(lines, pixels.height, shade => shade < row * 0.65).findLast(({ bottom }) => bottom < own.top)

  const read = async (band: Area | undefined) => {
    const values: Reading<number>[] = []
    for (const { left, right } of SCORE_COLUMNS) {
      const image = band ? cutText(pixels, { ...band, left, right }, { ink: brightInk, capHeight: VALUE_HEIGHT, maxGap: 0.012 }) : null
      values.push(await readText(image, recognise, text => normalise('count', text), text => parseValue('count', text)))
    }
    return values
  }
  const [killScore = nothing<number>(), attackScore = nothing<number>(), defenceScore = nothing<number>(), supportScore = nothing<number>()] = await read(own)
  const scores = { killScore, attackScore, defenceScore, supportScore }
  if (Object.values(scores).every(({ value }) => value === null)) return null

  const parts = await read(squad)
  const squadScore = parts.some(({ value }) => value === null)
    ? nothing<number>()
    : {
        value: parts.reduce((sum, { value }) => sum + (value ?? 0), 0),
        confidence: Math.min(...parts.map(({ confidence }) => confidence)),
        doubtful: parts.some(({ doubtful }) => doubtful),
      }
  return {
    screen: 'scoreboard',
    scores: { ...scores, squadScore },
    areas: {
      ...Object.fromEntries(SCORE_COLUMNS.map(({ id, left, right }) => [id, { ...own, left, right }])),
      ...squad && { squadScore: { ...squad, left: 0.2637 } },
    },
    header: await readHeader(pixels, recognise),
  }
}
