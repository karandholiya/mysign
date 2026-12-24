import type { BodyPoint } from './types'

/**
 * YOUR TURN (stage 2 exercise, explained in LEARN.md).
 *
 * Tell the signer to move closer or further back, using the width of the shoulders.
 *
 * - body[11] is the left shoulder and body[12] is the right shoulder
 * - x runs from 0 (left side of the picture) to 1 (right side)
 * - shoulders narrower than 0.12 of the picture: 'closer'
 * - shoulders wider than 0.6 of the picture: 'back'
 * - anything in between: 'good'
 * - no body, or a shoulder is missing: null
 *
 * To check your work: in distanceAdvice.test.ts change `describe.skip` to `describe`,
 * then run `npm test`.
 *
 * It returns null until you write it, and the Talk screen simply gives no advice.
 */
export function distanceAdvice(_body: BodyPoint[] | null): 'closer' | 'back' | 'good' | null {
  return null
}
