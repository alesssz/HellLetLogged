import type { Engine } from '@/reader/engine'
import type { ScreenshotReading } from '@/reader/read-screenshot'

let engine: Promise<Engine> | undefined

async function start(): Promise<Engine> {
  const { createEngine } = await import('@/reader/engine')
  return createEngine({ workerPath: '/ocr/worker.min.js', corePath: '/ocr', langPath: '/ocr', workerBlobURL: false })
}

async function pixelsOf(file: Blob): Promise<ImageData> {
  const image = await createImageBitmap(file)
  const context = new OffscreenCanvas(image.width, image.height).getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('This browser cannot read images')
  context.drawImage(image, 0, 0)
  return context.getImageData(0, 0, image.width, image.height)
}

/** Reads a screenshot inside the browser. Null when it shows none of the screens at the end of a match. */
export async function read(file: Blob): Promise<ScreenshotReading | null> {
  const [{ readScreenshot }, pixels] = await Promise.all([import('@/reader/read-screenshot'), pixelsOf(file)])
  // Kept for the next ones, as it takes longer to start than to read.
  engine ??= start()
  try {
    return await readScreenshot(pixels, (await engine).recognise)
  } catch (error) {
    engine = undefined
    throw error
  }
}
