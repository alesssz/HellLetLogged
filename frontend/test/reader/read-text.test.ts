import { expect, test } from 'vitest'
import { parseValue } from '../../src/reader/formats'
import { readText } from '../../src/reader/read-text'
import type { TextImage } from '../../src/reader/value-image'

const image: TextImage = { data: new Uint8Array(400).fill(255), width: 20, height: 20, glyphs: 2, capHeight: 12 }

function read(texts: string[]) {
  const queue = [...texts]
  return readText(
    image,
    () => Promise.resolve({ text: queue.shift() ?? '', confidence: 90 }),
    text => parseValue('count', text) === null ? null : text,
    text => parseValue('count', text),
  )
}

test('attempts that all agree give a sure value', async () => {
  expect(await read(['27', '27', '27', '27', '27', '27'])).toEqual({ value: 27, confidence: 1, doubtful: false })
})

test('later attempts can still cast doubt on the first ones', async () => {
  expect((await read(['21', '21', '21', '21', '27', '27'])).doubtful).toBe(true)
})

test('one attempt that disagrees is not enough for a doubt', async () => {
  expect(await read(['27', '27', '27', '27', '27', '21'])).toMatchObject({ value: 27, doubtful: false })
})
