import type { Point, TrackedFrame } from './types'

/** The sign model expects this many points per image, always in the same order. */
export const POINTS_PER_IMAGE = 543
const FACE = { start: 0, count: 468 }
const LEFT_HAND = { start: 468, count: 21 }
// Points 489 to 521 are the body. This model never reads them, so we leave them empty.
const RIGHT_HAND = { start: 522, count: 21 }

/**
 * Puts a sign in the shape the model learned from: x, y and z of every point, image by
 * image. "Not a number" tells the model that a point was not seen.
 *
 * There is no need to correct for distance or position. The model does that itself.
 */
export function toModelInput(images: TrackedFrame[]): Float32Array {
  const input = new Float32Array(images.length * POINTS_PER_IMAGE * 3).fill(NaN)
  images.forEach((image, index) => {
    const write = (points: Point[] | null, { start, count }: { start: number; count: number }) => {
      points?.slice(0, count).forEach(({ x, y, z }, point) => {
        input.set([x, y, z], (index * POINTS_PER_IMAGE + start + point) * 3)
      })
    }
    write(image.face, FACE)
    write(image.leftHand, LEFT_HAND)
    write(image.rightHand, RIGHT_HAND)
  })
  return input
}
