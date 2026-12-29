/**
 * Measures the reader on the screenshots in `private/`, each with the values it
 * should give in a JSON file of the same name. Heights can be given to try the
 * same screenshots at a lower resolution: `pnpm ocr:measure 1440 1080`.
 */
import { existsSync } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import { extname, join } from 'node:path'
import sharp from 'sharp'
import type { Reading } from '../src/reader/read-text'
import type { Pixels } from '../src/reader/pixels'
import { createEngine } from '../src/reader/engine'
import { readScreenshot, type ScreenshotReading } from '../src/reader/read-screenshot'
import { compare, type Comparison, type Expected } from './compare'
import { parseExpected } from './expected'
import { localLanguage } from './local-language'

interface ExpectedFile {
  /** The Personal Stats, when it does not say. */
  screen?: ScreenshotReading['screen']
  /** False for images the reader must refuse. */
  readable?: boolean
  /** Written as on the screen: `57:22`, `8.59%`. */
  fields?: Record<string, string>
  /** What the other screens show. */
  values?: Expected
  header?: Expected
}

const FOLDER = join(import.meta.dirname, '../../private')
/** Nicknames are corrected by hand, and do not count towards the target. */
const NAMES = ['nemesis', 'victim', 'role']
const TARGET = 0.98

const heights = process.argv.slice(2).map(Number)

async function loadPixels(file: string, height?: number): Promise<Pixels> {
  const image = sharp(file).ensureAlpha()
  const { data, info } = await (height ? image.resize({ height }) : image).raw().toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

function pick(values: Expected, names: boolean): Expected {
  return Object.fromEntries(Object.entries(values).filter(([field]) => NAMES.includes(field) === names))
}

function readingsOf(reading: ScreenshotReading): Record<string, Reading<number | string>> {
  if (reading.screen === 'stats') return reading.fields
  if (reading.screen === 'scoreboard') return reading.scores
  return { level: reading.level, ...reading.roles[0] && { role: reading.roles[0] } }
}

function describe({ errors }: Comparison): string {
  return errors
    .map(({ field, expected, read, silent }) => `    ${silent ? 'SILENT ' : 'flagged'} ${field}: ${expected} read as ${read ?? 'nothing'}`)
    .join('\n')
}

const images = (await readdir(FOLDER)).filter(name => /\.(jpe?g|png|webp)$/i.test(name)).sort()
const engine = await createEngine(localLanguage)
const sum = { total: 0, correct: 0, correctButDoubtful: 0, silent: 0 }
let failures = 0

for (const image of images) {
  const expectedPath = join(FOLDER, `${image.slice(0, -extname(image).length)}.json`)
  if (!existsSync(expectedPath)) {
    console.log(`${image}: skipped, it has no file of expected values`)
    continue
  }
  const expected = JSON.parse(await readFile(expectedPath, 'utf8')) as ExpectedFile
  const fields = { ...parseExpected(expected.fields ?? {}), ...expected.values }
  const { screen: wanted = 'stats', readable = true } = expected
  for (const height of heights.length > 0 ? heights : [undefined]) {
    const pixels = await loadPixels(join(FOLDER, image), height)
    const start = performance.now()
    const reading = await readScreenshot(pixels, engine.recognise)
    const seconds = ((performance.now() - start) / 1000).toFixed(1)
    const label = `${image} (${pixels.width} x ${pixels.height}, ${seconds} s)`

    if (!reading || !readable || reading.screen !== wanted) {
      const right = !reading && !readable
      if (!right) failures++
      console.log(`${label}: ${reading?.screen ?? 'not recognised'}, ${right ? 'as expected' : 'WRONG'}`)
      continue
    }
    const read = readingsOf(reading)
    const numbers = compare(read, pick(fields, false))
    const names = compare(read, pick(fields, true))
    const { score, side, server, mode, map } = reading.header
    const header = compare({
      score,
      side,
      server,
      mode,
      map: { ...map, value: map.value?.toUpperCase() ?? null },
    }, { ...expected.header, ...expected.header?.map && { map: String(expected.header.map).toUpperCase() } })

    sum.total += numbers.total
    sum.correct += numbers.correct
    sum.correctButDoubtful += numbers.correctButDoubtful
    sum.silent += numbers.errors.filter(error => error.silent).length
    console.log(`${label}: ${numbers.correct}/${numbers.total} numbers, ${names.correct}/${names.total} names, ${header.correct}/${header.total} header`)
    for (const comparison of [numbers, names, header]) {
      if (comparison.errors.length > 0) console.log(describe(comparison))
    }
  }
}
await engine.close()

const share = sum.total === 0 ? 0 : sum.correct / sum.total
console.log(`\nNumbers read correctly: ${sum.correct}/${sum.total} (${(share * 100).toFixed(1)}%, target ${TARGET * 100}%)`)
console.log(`Wrong and not flagged: ${sum.silent}`)
console.log(`Right but flagged as doubtful: ${sum.correctButDoubtful}`)
if (failures > 0) console.log(`Images recognised wrongly: ${failures}`)
process.exitCode = share >= TARGET && sum.silent === 0 && failures === 0 ? 0 : 1
