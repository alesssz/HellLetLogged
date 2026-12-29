import type { Pixels } from './pixels'
import { readExperience, type ExperienceReading } from './read-experience'
import { readScoreboard, type ScoreboardReading } from './read-scoreboard'
import { readStats, type StatsReading } from './read-stats'
import type { Recognise } from './read-text'

export type ScreenshotReading = StatsReading | ScoreboardReading | ExperienceReading

/** Reads any of the screens at the end of a match, or returns null when the image shows none of them. */
export async function readScreenshot(pixels: Pixels, recognise: Recognise): Promise<ScreenshotReading | null> {
  return await readStats(pixels, recognise) ?? await readScoreboard(pixels, recognise) ?? await readExperience(pixels, recognise)
}
