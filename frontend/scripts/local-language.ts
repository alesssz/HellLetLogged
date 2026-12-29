import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import type { EngineFiles } from '../src/reader/engine'

const packageFolder = dirname(createRequire(import.meta.url).resolve('@tesseract.js-data/eng/package.json'))

/** The language data installed as a dependency, so that nothing is downloaded. */
export const localLanguage: EngineFiles = {
  langPath: join(packageFolder, '4.0.0_best_int'),
  cacheMethod: 'none',
  gzip: true,
}
