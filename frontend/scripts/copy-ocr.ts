/** Puts Tesseract's files among those the app serves: the browser would otherwise download them from a public CDN. */
import { cp, mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, dirname, join } from 'node:path'
import { localLanguage } from './local-language'

const TARGET = join(import.meta.dirname, '../public/ocr')

const tesseract = createRequire(import.meta.url).resolve('tesseract.js/package.json')
const core = dirname(createRequire(tesseract).resolve('tesseract.js-core/package.json'))

const files = [
  join(dirname(tesseract), 'dist/worker.min.js'),
  // Each browser loads the fastest one it can run.
  ...['relaxedsimd-lstm', 'simd-lstm', 'lstm'].map(kind => join(core, `tesseract-core-${kind}.wasm.js`)),
  join(localLanguage.langPath, 'eng.traineddata.gz'),
]

await mkdir(TARGET, { recursive: true })
await Promise.all(files.map(file => cp(file, join(TARGET, basename(file)))))
