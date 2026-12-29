import type { FieldType } from '@hell-let-logged/shared'

export type NumericType = Extract<FieldType, 'count' | 'distance' | 'duration' | 'percent' | 'ratio'>

/**
 * What Tesseract returns for digits of the game's narrow typeface. Limiting it
 * to digits does not help: it then returns nothing instead of a wrong letter.
 */
const LOOKALIKES = new Map(Object.entries({
  '0': 'OoDQU', '1': 'IlLi|![]', '2': 'Zz', '4': 'A', '5': 'Ss', '8': 'B',
  '11': 'n', 'M': 'm', ':': ';',
}).flatMap(([meant, letters]) => [...letters].map(letter => [letter, meant] as const)))

/** Strict on purpose: a lost comma, dot or colon must not pass for a smaller or larger number. */
const FORMATS: Record<NumericType, RegExp> = {
  count: /^\d{1,3}(,\d{3})*$/,
  distance: /^\d{1,4}M$/,
  duration: /^(\d+:)?\d{1,2}:[0-5]\d$/,
  percent: /^\d{1,3}\.\d\d%$/,
  ratio: /^\d+\.\d\d$/,
}

const PLAYER = /^(.*\S)\s*[([{]\s*(\S{1,3}?)\s*[)\]}]$/

/** The text with lookalike letters turned to digits, or null when the game would not write it so. */
export function normalise(type: NumericType, text: string): string | null {
  const digits = [...text.replace(/\s/g, '')].map(character => LOOKALIKES.get(character) ?? character).join('')
  return FORMATS[type].test(digits) ? digits : null
}

export function parseValue(type: NumericType, text: string): number | null {
  const digits = normalise(type, text)
  if (digits === null) return null
  switch (type) {
    case 'count': return Number(digits.replaceAll(',', ''))
    case 'distance': return Number(digits.slice(0, -1))
    case 'duration': return digits.split(':').reduce((total, part) => total * 60 + Number(part), 0)
    // Counted in hundredths of a percent, as 9.45 / 100 is not exactly 0.0945.
    case 'percent': return Number(digits.slice(0, -1).replace('.', '')) / 10_000
    case 'ratio': return Number(digits)
  }
}

export interface Player {
  name: string
  kills: number
}

export function parsePlayer(text: string): Player | null {
  const [, name, count] = PLAYER.exec(text.trim()) ?? []
  if (!name || !count) return null
  const kills = parseValue('count', count)
  return kills === null ? null : { name, kills }
}
