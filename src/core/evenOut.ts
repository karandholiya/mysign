import type { Point, TrackedFrame } from './types'

/** The model learned from phone videos with this many images per second. */
const IMAGES_PER_SECOND = 30

/**
 * Rebuilds a sign with evenly spaced images, so that a slow computer does not make
 * the sign look faster to the model. Images in between are blended from their neighbours.
 */
export function evenOut(images: TrackedFrame[]): TrackedFrame[] {
  const first = images[0]
  const last = images.at(-1)
  if (!first || !last) return []

  const step = 1000 / IMAGES_PER_SECOND
  const count = Math.round((last.time - first.time) / step) + 1
  let next = 0
  return Array.from({ length: count }, (_, index) => {
    const time = first.time + index * step
    while (next < images.length - 1 && images[next]!.time < time) next++
    const after = images[next]!
    const before = images[Math.max(0, next - 1)]!
    const gap = after.time - before.time
    const share = gap > 0 ? Math.min(1, Math.max(0, (time - before.time) / gap)) : 1
    return {
      ...(share < 0.5 ? before : after),
      time,
      leftHand: blend(before.leftHand, after.leftHand, share),
      rightHand: blend(before.rightHand, after.rightHand, share),
      face: blend(before.face, after.face, share),
    }
  })
}

function blend(before: Point[] | null, after: Point[] | null, share: number): Point[] | null {
  if (!before || !after || before === after) return share < 0.5 ? before : after
  return before.map((from, index) => {
    const to = after[index]!
    const mix = (a: number, b: number) => a + (b - a) * share
    return { x: mix(from.x, to.x), y: mix(from.y, to.y), z: mix(from.z, to.z) }
  })
}
