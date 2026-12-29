export interface Settled {
  text: string
  /**
   * From 0 to 1: the share of attempts that agree, less those for the strongest
   * alternative. Halved when the number of characters does not fit.
   */
  confidence: number
}

/**
 * Chooses among several attempts at the same text. Tesseract's typical mistake
 * here is to drop one of two equal characters (`19:11` read as `19:1`), often in
 * most attempts: the characters counted in the image outvote it.
 */
export function settle(readings: (string | null)[], glyphs: number): Settled | null {
  const votes = new Map<string, number>()
  for (const text of readings) {
    if (text) votes.set(text, (votes.get(text) ?? 0) + 1)
  }
  const ranked = [...votes]
    .map(([text, count]) => ({ text, count, fits: text.replace(/\s/g, '').length === glyphs }))
    .sort((a, b) => Number(b.fits) - Number(a.fits) || b.count - a.count)
  const [best, second] = ranked
  if (!best) return null
  const against = second?.fits === best.fits ? second.count : 0
  return { text: best.text, confidence: (best.count - against) / readings.length * (best.fits ? 1 : 0.5) }
}
