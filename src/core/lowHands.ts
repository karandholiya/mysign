import type { Point, TrackedFrame } from './types'

/** The lower edge of a normal webcam picture, in shoulder widths under the nose. */
const LOWEST = 1.95

/**
 * Leaves out hands that are lower than a webcam on a desk would show. The languages were learned from
 * such pictures, where resting hands are out of sight. When more of the person is in the picture, the
 * app would see hands that rest in the lap or hang down, and take them for a part of the sign.
 */
export function leaveOutLowHands(images: TrackedFrame[]): TrackedFrame[] {
  return images.map((image) => {
    const [nose, left, right] = [image.body?.[0], image.body?.[11], image.body?.[12]]
    if (!nose || !left || !right) return image
    const shoulders = Math.hypot((left.x - right.x) * image.aspect, left.y - right.y)
    const edge = nose.y + LOWEST * shoulders
    const keep = (hand: Point[] | null) => (hand?.every(({ y }) => y < edge) ? hand : null)
    return { ...image, leftHand: keep(image.leftHand), rightHand: keep(image.rightHand) }
  })
}
