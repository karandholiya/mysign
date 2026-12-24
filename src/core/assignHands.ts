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

const LEFT_WRIST = 15
const RIGHT_WRIST = 16
const MIN_VISIBILITY = 0.5
/** Below this gap (as a share of image height) the wrists are too close to tell apart. */
const MIN_GAP = 0.05

/**
 * Decides which detected hand is the left one and which is the right one.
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
  const [first, second] = [...hands].sort((a, b) => b.score - a.score)
  if (!first) return { leftHand: null, rightHand: null }

  const firstIsLeft =
    decideFromWrists(first, second, body, aspect) ?? first.label === 'Left'
  const other = second?.points ?? null
  return firstIsLeft
    ? { leftHand: first.points, rightHand: other }
    : { leftHand: other, rightHand: first.points }
}

function decideFromWrists(
  first: DetectedHand,
  second: DetectedHand | undefined,
  body: BodyPoint[] | null,
  aspect: number,
): boolean | null {
  const left = body?.[LEFT_WRIST]
  const right = body?.[RIGHT_WRIST]
  if (!left || !right) return null
  if (left.visibility < MIN_VISIBILITY || right.visibility < MIN_VISIBILITY) return null

  const distance = (hand: DetectedHand, wrist: Point) => {
    const point = hand.points[0]
    return point ? Math.hypot((point.x - wrist.x) * aspect, point.y - wrist.y) : 0
  }
  // Total distance if the first hand is the left one, and if it is the right one.
  let asLeft = distance(first, left)
  let asRight = distance(first, right)
  if (second) {
    asLeft += distance(second, right)
    asRight += distance(second, left)
  }
  return Math.abs(asLeft - asRight) < MIN_GAP ? null : asLeft < asRight
}
