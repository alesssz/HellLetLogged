import { createWorker, OEM, PSM, type WorkerOptions } from 'tesseract.js'
import type { Recognise } from './read-text'

export interface Engine {
  recognise: Recognise
  close: () => Promise<void>
}

/** Where Tesseract.js finds its files: by default it would download them from a public CDN. */
export type EngineFiles = Partial<WorkerOptions> & { langPath: string }

export async function createEngine(files: EngineFiles): Promise<Engine> {
  const worker = await createWorker('eng', OEM.LSTM_ONLY, files)
  await worker.setParameters({
    tessedit_pageseg_mode: PSM.SINGLE_LINE,
    // The prepared images carry no resolution, and Tesseract would warn about each one.
    user_defined_dpi: '300',
  })
  return {
    recognise: async (image) => {
      const { data } = await worker.recognize(image as Parameters<typeof worker.recognize>[0])
      return { text: data.text, confidence: data.confidence }
    },
    close: async () => {
      await worker.terminate()
    },
  }
}
