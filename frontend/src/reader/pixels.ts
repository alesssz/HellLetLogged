/** The shape of the browser's `ImageData`, so that a canvas can be read as it is. */
export interface Pixels {
  /** Red, green, blue and alpha of each pixel, row by row. */
  data: Uint8Array | Uint8ClampedArray
  width: number
  height: number
}

/** One byte per pixel, dark text on white. */
export interface GreyImage {
  data: Uint8Array
  width: number
  height: number
}

export type Ink = (red: number, green: number, blue: number) => boolean

/** Values are yellow, the victim red: this leaves out labels and dotted lines, which are grey. */
export const valueInk: Ink = (red, _green, blue) => red > 110 && red - blue > 40

export const whiteInk: Ink = (red, green, blue) => Math.min(red, green, blue) > 120

/** White alone, without the yellow beside it. */
export const neutralInk: Ink = (red, green, blue) => whiteInk(red, green, blue) && Math.max(red, green, blue) - Math.min(red, green, blue) < 40

/** Whatever its colour: a squad has its scores in green, or in yellow when it is the best. */
export const brightInk: Ink = (red, green, blue) => Math.max(red, green, blue) > 130

export function hasInk(pixels: Pixels, ink: Ink, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= pixels.width || y >= pixels.height) return false
  const index = (y * pixels.width + x) * 4
  const { data } = pixels
  return ink(data[index] ?? 0, data[index + 1] ?? 0, data[index + 2] ?? 0)
}
