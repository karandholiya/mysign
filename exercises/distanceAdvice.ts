import type { BodyPoint } from '../src/core/types'

/**
 * YOUR TURN (exercise of stage 2, explained in LEARN.md).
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
 * To check your work: npm run exercise distanceAdvice
 *
 * The app already works without it: its own version is in src/core/distanceAdvice.ts. Look there afterwards.
 */
export function distanceAdvice(_body: BodyPoint[] | null): 'closer' | 'back' | 'good' | null {
  return null
}
