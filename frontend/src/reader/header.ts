import { SCORE_AREA, SCORE_HEIGHT, SIDE_AREA, SIDE_HEIGHT, TITLE_AREA, TITLE_HEIGHT } from './layout'
import { valueInk, whiteInk, type Pixels } from './pixels'
import { nothing, readText, type Reading, type Recognise } from './read-text'
import { cutText, textLines } from './value-image'

export interface Header {
  /** The player's own first, as on the screen. */
  score: Reading<string>
  side: Reading<'Allies' | 'Axis'>
  server: Reading<string>
  mode: Reading<'Warfare' | 'Offensive' | 'Skirmish'>
  /** As on the screen, which does not show the time of day. */
  map: Reading<string>
}

const SIDES = { ALLIES: 'Allies', AXIS: 'Axis' } as const
const MODES = { WARFARE: 'Warfare', OFFENSIVE: 'Offensive', SKIRMISH: 'Skirmish' } as const
const TITLE = /^(WARFARE|OFFENSIVE|SKIRMISH)\s*[-–—]\s*(\S.*)$/

const digitsAndDash = (text: string) => {
  const compact = text.replace(/\s/g, '').replace(/[–—]/g, '-').replace(/[OoDQ]/g, '0').replace(/[Il|]/g, '1')
  return /^\d-\d$/.test(compact) ? compact : null
}

export async function readHeader(pixels: Pixels, recognise: Recognise): Promise<Header> {
  const scoreImage = cutText(pixels, SCORE_AREA, { ink: valueInk, capHeight: SCORE_HEIGHT, maxGap: 0.05 })
  const sideImage = cutText(pixels, SIDE_AREA, { ink: whiteInk, capHeight: SIDE_HEIGHT, maxGap: 0.03 })
  // Without a server the title moves up.
  const [title, server] = textLines(pixels, TITLE_AREA, whiteInk, TITLE_HEIGHT).reverse()
    .map(area => cutText(pixels, area, { ink: whiteInk, capHeight: TITLE_HEIGHT, maxGap: 0.03 }))

  const titleText = await readText(title ?? null, recognise, text => TITLE.test(text) ? text : null, text => TITLE.exec(text))
  const [, mode, name] = titleText.value ?? []
  return {
    score: await readText(scoreImage, recognise, digitsAndDash, text => text),
    side: await readText(sideImage, recognise, text => text in SIDES ? text : null, text => SIDES[text as keyof typeof SIDES]),
    server: await readText(server ?? null, recognise, text => text || null, text => text),
    mode: mode ? { ...titleText, value: MODES[mode as keyof typeof MODES] } : nothing(),
    map: name ? { ...titleText, value: name } : nothing(),
  }
}
