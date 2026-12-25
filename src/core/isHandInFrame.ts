import type { Point } from './types'

/** Says whether a whole hand is inside the picture, with a little room at all four edges. */
export function isHandInFrame(hand: Point[], margin = 0.02): boolean {
  const isInside = (value: number) => value >= margin && value <= 1 - margin
  return hand.every(({ x, y }) => isInside(x) && isInside(y))
}
