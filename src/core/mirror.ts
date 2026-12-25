import type { Point, TrackedFrame } from './types'

/** Face points that change places when a face is mirrored. The other ones lie in the middle. */
const PAIRS = [
  // lips
  [61, 291], [185, 409], [40, 270], [39, 269], [37, 267], [146, 375], [91, 321], [181, 405],
  [84, 314], [78, 308], [191, 415], [80, 310], [81, 311], [82, 312], [95, 324], [88, 318],
  [178, 402], [87, 317],
  // nose
  [98, 327],
  // eyes
  [33, 263], [7, 249], [163, 390], [144, 373], [145, 374], [153, 380], [154, 381], [155, 382],
  [133, 362], [246, 466], [161, 388], [160, 387], [159, 386], [158, 385], [157, 384], [173, 398],
] as const

/** Body points that change places: shoulders, elbows, wrists and so on. */
const BODY_PAIRS = Array.from({ length: 11 }, (_, i) => [11 + 2 * i, 12 + 2 * i] as const)

/** Shows the same sign as if the other hand had made it. */
export function mirror(images: TrackedFrame[]): TrackedFrame[] {
  const flip = <P extends Point>(points: P[] | null) =>
    points && points.map((point) => ({ ...point, x: 1 - point.x }))
  return images.map((image) => {
    const face = flip(image.face)
    if (face) for (const [a, b] of PAIRS) [face[a], face[b]] = [face[b]!, face[a]!]
    const body = flip(image.body)
    if (body) for (const [a, b] of BODY_PAIRS) [body[a], body[b]] = [body[b]!, body[a]!]
    return { ...image, body, leftHand: flip(image.rightHand), rightHand: flip(image.leftHand), face }
  })
}
