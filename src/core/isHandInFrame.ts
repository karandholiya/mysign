import type { Point } from './types'

/**
 * YOUR TURN (stage 1 exercise, explained in LEARN.md).
 *
 * Say whether a whole hand is inside the camera image.
 *
 * - x and y run from 0 (left / top) to 1 (right / bottom)
 * - every point must be at least `margin` away from all four edges
 * - return true or false
 *
 * To check your work: in isHandInFrame.test.ts change `describe.skip` to
 * `describe`, then run `npm test`.
 *
 * It returns null ("not known") until you write it, and the camera screen
 * simply does not show the in-frame message.
 */
export function isHandInFrame(_hand: Point[], _margin = 0.02): boolean | null {
  return null
}
