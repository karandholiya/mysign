import { mirror } from './mirror'
import type { Point, TrackedFrame } from './types'

/**
 * A second description of a sign, next to the model's summary: where the hands are and which
 * shape they have, at a few moments. The model was made for one-handed American signs.
 * These numbers help with two-handed signs and with places that it learned to ignore.
 */
const MOMENTS = 12
/** Tips of the five fingers, then the start of the index finger and of the little finger. */
const SHAPE_POINTS = [4, 8, 12, 16, 20, 5, 17] as const
/** The middle of the hand. Its distance to the wrist is the size of the hand. */
const MIDDLE = 9
/** How much places and shapes count. These bring them to the size of the model's summary. */
const PLACE = 1.1
const SHAPE = 0.19
/** Height of a resting hand, in shoulder widths below the shoulders. */
const RESTING = 1.6

const PER_HAND = 2 * (1 + SHAPE_POINTS.length)
export const MOVEMENT_SIZE = MOMENTS * 2 * PER_HAND

/** For each moment the left hand, then the right hand: x and y of the wrist, then of the fingers. */
export function describeMovement(images: TrackedFrame[]): Float32Array {
  const result = new Float32Array(MOVEMENT_SIZE)
  const viewer = findShoulders(images)
  const first = images[0]
  const last = images.at(-1)
  if (!viewer || !first || !last) return result

  const rows = images.map((image) => [
    ...describeHand(image.leftHand, image.body?.[15], image.aspect, viewer),
    ...describeHand(image.rightHand, image.body?.[16], image.aspect, viewer),
  ])
  for (let column = 0; column < 2 * PER_HAND; column++) {
    const seen = images
      .map(({ time }, i) => ({ time, value: rows[i]![column]! }))
      .filter(({ value }) => Number.isFinite(value))
    for (let moment = 0; moment < MOMENTS; moment++) {
      const time = first.time + ((last.time - first.time) * moment) / (MOMENTS - 1)
      result[moment * 2 * PER_HAND + column] = valueAt(seen, time)
    }
  }
  return result
}

/**
 * Turns a sign around if the left hand does most of the work. So a language needs to learn
 * every sign only once, and it works for left-handed signers too.
 */
export function busyHandRight(images: TrackedFrame[]): TrackedFrame[] {
  const movement = describeMovement(images)
  const work = [0, 0]
  for (const hand of [0, 1]) {
    const place = (moment: number, axis: number) =>
      movement[(moment * 2 + hand) * PER_HAND + axis]! / PLACE
    for (let moment = 0; moment < MOMENTS; moment++) {
      if (moment > 0) {
        work[hand]! += Math.hypot(
          place(moment, 0) - place(moment - 1, 0),
          place(moment, 1) - place(moment - 1, 1),
        )
      }
      // A hand that is held high works too, even if it stands still.
      work[hand]! += (2 * Math.max(0, RESTING - place(moment, 1))) / MOMENTS
    }
    const seen = images.filter((image) => (hand === 0 ? image.leftHand : image.rightHand)).length
    work[hand]! += seen / images.length
  }
  return work[0]! > work[1]! ? mirror(images) : images
}

interface Shoulders {
  x: number
  y: number
  width: number
}

function findShoulders(images: TrackedFrame[]): Shoulders | null {
  const seen = images.flatMap(({ body, aspect }) => {
    const [left, right] = [body?.[11], body?.[12]]
    if (!left || !right) return []
    const width = Math.hypot((left.x - right.x) * aspect, left.y - right.y)
    return [{ x: ((left.x + right.x) / 2) * aspect, y: (left.y + right.y) / 2, width }]
  })
  const middle = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1]!
  const found = {
    x: middle(seen.map(({ x }) => x)),
    y: middle(seen.map(({ y }) => y)),
    width: middle(seen.map(({ width }) => width)),
  }
  return found.width > 0 ? found : null
}

function describeHand(
  hand: Point[] | null,
  bodyWrist: Point | undefined,
  aspect: number,
  shoulders: Shoulders,
): number[] {
  const wrist = hand?.[0] ?? bodyWrist
  const place = wrist
    ? [
        ((wrist.x * aspect - shoulders.x) / shoulders.width) * PLACE,
        ((wrist.y - shoulders.y) / shoulders.width) * PLACE,
      ]
    : [NaN, NaN]
  if (!hand) return [...place, ...SHAPE_POINTS.flatMap(() => [NaN, NaN])]
  const start = hand[0]!
  const size = Math.hypot((hand[MIDDLE]!.x - start.x) * aspect, hand[MIDDLE]!.y - start.y) || 1
  const shape = SHAPE_POINTS.flatMap((point) => [
    (((hand[point]!.x - start.x) * aspect) / size) * SHAPE,
    ((hand[point]!.y - start.y) / size) * SHAPE,
  ])
  return [...place, ...shape]
}

/** The value at a time, blended from the images before and after it. 0 if it was never seen. */
function valueAt(seen: { time: number; value: number }[], time: number): number {
  if (seen.length === 0) return 0
  const next = seen.findIndex((point) => point.time >= time)
  if (next === -1) return seen.at(-1)!.value
  const after = seen[next]!
  const before = seen[next - 1]
  if (!before) return after.value
  const share = (time - before.time) / (after.time - before.time)
  return before.value + (after.value - before.value) * share
}
