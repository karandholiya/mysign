import type { BodyPoint, Point, TrackedFrame } from '../src/core/types'

const STEP_MS = 33
const REST_BEFORE_MS = 330
const REST_AFTER_MS = 600
/** Where hands rest, in shoulder widths below the shoulders. */
const RESTING_DEPTH = 1.9
/** Hands that stay lower than this do not take part in the sign. */
const LOW = 1.4

/**
 * Adds what clips from a conversation lack: hands that come up before the sign, and go down after
 * it. People who use the app do that around every sign.
 *
 * The movement is calculated, not recorded. It has a different speed in every clip (`seed`).
 */
export function raiseAndLower(images: TrackedFrame[], seed: number): TrackedFrame[] {
  const random = randomNumbers(seed)
  const [first, last] = [images[0], images.at(-1)]
  if (!first || !last) return images

  // A hand that rests is often outside the picture. The dataset fills in a place for it anyway.
  const hidden = {
    left: images.every((image) => isLow(image.leftHand, image)) && random() < 0.5,
    right: images.every((image) => isLow(image.rightHand, image)) && random() < 0.5,
  }
  const shown = images.map((image) => ({
    ...image,
    leftHand: hidden.left ? null : image.leftHand,
    rightHand: hidden.right ? null : image.rightHand,
  }))

  const up = 150 + random() * 250
  const down = 150 + random() * 250
  const start = first.time - up - REST_BEFORE_MS
  const end = last.time + down + REST_AFTER_MS
  const before = steps(start, first.time).map((time) => ({
    ...lowered(shown[0]!, smooth((first.time - time) / up)),
    time,
  }))
  const after = steps(last.time + STEP_MS, end).map((time) => ({
    ...lowered(shown.at(-1)!, smooth((time - last.time) / down)),
    time,
  }))
  return [...before, ...shown, ...after]
}

const steps = (from: number, to: number) =>
  Array.from({ length: Math.max(0, Math.ceil((to - from) / STEP_MS)) }, (_, i) => from + i * STEP_MS)

/** Hands start slowly, are fastest halfway, and end slowly. */
const smooth = (share: number) => {
  const part = Math.min(1, Math.max(0, share))
  return part * part * (3 - 2 * part)
}

/** The same image with the hands on their way to the resting place. 0 is not at all, 1 is resting. */
function lowered(image: TrackedFrame, share: number): TrackedFrame {
  const { body } = image
  const shoulders = findShoulders(image)
  if (!body || !shoulders) return image
  const newBody = body.map((point) => ({ ...point }))
  const lower = (hand: Point[] | null, side: 'left' | 'right') => {
    const [shoulder, elbow, wrist] = side === 'left' ? [11, 13, 15] : [12, 14, 16]
    const from = hand?.[0] ?? body[wrist!]!
    const x = (body[shoulder!]!.x - from.x) * share
    const y = Math.max(0, shoulders.y + shoulders.width * RESTING_DEPTH - from.y) * share
    move(newBody, wrist!, x, y)
    move(newBody, elbow!, x / 2, y / 2)
    if (!hand) return null
    const moved = hand.map((point) => ({ ...point, x: point.x + x, y: point.y + y }))
    return moved[0]!.y > 1 ? null : moved // below the picture
  }
  return {
    ...image,
    leftHand: lower(image.leftHand, 'left'),
    rightHand: lower(image.rightHand, 'right'),
    body: newBody,
  }
}

function move(body: BodyPoint[], index: number, x: number, y: number) {
  const point = body[index]!
  body[index] = { ...point, x: point.x + x, y: point.y + y }
}

function findShoulders({ body, aspect }: TrackedFrame) {
  const [left, right] = [body?.[11], body?.[12]]
  if (!left || !right) return null
  return {
    y: (left.y + right.y) / 2,
    width: Math.hypot((left.x - right.x) * aspect, left.y - right.y),
  }
}

function isLow(hand: Point[] | null, image: TrackedFrame): boolean {
  const shoulders = findShoulders(image)
  return !hand || !shoulders || hand[0]!.y > shoulders.y + shoulders.width * LOW
}

/** The same numbers every time for the same seed, so that results can be repeated ("mulberry32"). */
function randomNumbers(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}
