import type { BodyPoint, Point } from './types'

export interface DetectedHand {
  points: Point[]
  /** The hand model's own guess, from the signer's point of view. */
  label: 'Left' | 'Right'
  score: number
}

export interface AssignedHands {
  leftHand: Point[] | null
  rightHand: Point[] | null
}

const NOSE = 0
const LEFT_SHOULDER = 11
const RIGHT_SHOULDER = 12
const LEFT_WRIST = 15
const RIGHT_WRIST = 16

// All limits are in shoulder widths, so it does not matter how far away the person is.
/** A hand this close to a wrist of the body belongs to that arm. */
const NEAR = 0.5
/** A circle around the nose. A real hand mostly does not fit in it: the wrist sticks out. */
const FACE = 0.5
/** For a real hand in this circle, the body model sees a raised wrist nearby, but not exactly there. */
const NEAR_FACE = 0.9
/** Below this difference the wrists are too close together to tell apart. */
const MIN_GAP = 0.15

/**
 * Decides which detected hand is the left one and which is the right one, and leaves out
 * faces that were taken for hands.
 *
 * The hand model guesses from hand shape alone and sometimes swaps them. The body
 * model knows which wrist belongs to which arm, so we trust it whenever the answer
 * is clear, and use the hand model's guess when it is not.
 */
export function assignHands(
  hands: DetectedHand[],
  body: BodyPoint[] | null,
  aspect: number,
): AssignedHands {
  const distance = body && measureFrom(body, aspect)
  const [first, second] = hands
    .filter((hand, _, all) => !distance || !isFace(hand, all, distance))
    .sort((a, b) => b.score - a.score)
  if (!first) return { leftHand: null, rightHand: null }

  const firstIsLeft =
    (distance && decideFromWrists(first, second, distance)) ?? first.label === 'Left'
  const other = second?.points ?? null
  return firstIsLeft
    ? { leftHand: first.points, rightHand: other }
    : { leftHand: other, rightHand: first.points }
}

/** Measures how far a point is from some points of the body. */
function measureFrom(body: BodyPoint[], aspect: number) {
  const between = (a: Point, b: Point) => Math.hypot((a.x - b.x) * aspect, a.y - b.y)
  const shoulders = between(body[LEFT_SHOULDER]!, body[RIGHT_SHOULDER]!)
  const from = (index: number) => (point: Point) => between(body[index]!, point) / shoulders
  return { nose: from(NOSE), leftWrist: from(LEFT_WRIST), rightWrist: from(RIGHT_WRIST) }
}
type Distance = ReturnType<typeof measureFrom>

const isNearWrist = ({ points }: DetectedHand, { leftWrist, rightWrist }: Distance) =>
  Math.min(leftWrist(points[0]!), rightWrist(points[0]!)) < NEAR

/**
 * The hand model can take a face for a hand. The app would then wait forever for this hand
 * to go down. We notice it because the "hand" lies in the face while both arms are elsewhere,
 * or while the raised arm belongs to another hand.
 */
function isFace(hand: DetectedHand, all: DetectedHand[], distance: Distance): boolean {
  if (isNearWrist(hand, distance)) return false
  if (!hand.points.every((point) => distance.nose(point) < FACE)) return false
  const freeArms = [distance.leftWrist, distance.rightWrist].filter(
    (from) => !all.some((other) => from(other.points[0]!) < NEAR),
  )
  return !freeArms.some((from) => from(hand.points[0]!) < NEAR_FACE)
}

/** Works also when one arm hangs down, out of the picture: the body model guesses where it is. */
function decideFromWrists(
  first: DetectedHand,
  second: DetectedHand | undefined,
  distance: Distance,
): boolean | null {
  const hands = second ? [first, second] : [first]
  if (!hands.every((hand) => isNearWrist(hand, distance))) return null

  // Total distance if the first hand is the left one, and if it is the right one.
  let asLeft = distance.leftWrist(first.points[0]!)
  let asRight = distance.rightWrist(first.points[0]!)
  if (second) {
    asLeft += distance.rightWrist(second.points[0]!)
    asRight += distance.leftWrist(second.points[0]!)
  }
  return Math.abs(asLeft - asRight) < MIN_GAP ? null : asLeft < asRight
}
