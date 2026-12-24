/**
 * YOUR TURN (stage 4 exercise, explained in LEARN.md).
 *
 * Tell how much two lists of numbers point in the same direction. This is called "cosine
 * similarity". The Languages screen uses it to warn that two signs are easy to mix up.
 *
 * - multiply the numbers at the same place, and add up the results
 * - divide that by the length of `a` and by the length of `b`. The length of a list is the
 *   square root of the sum of its squares
 * - the answer is 1 for the same direction, 0 for nothing in common, -1 for the opposite
 * - if one list has only zeros, its length is 0 and you cannot divide: return 0
 *
 * To check your work: in similarity.test.ts change `describe.skip` to `describe`,
 * then run `npm test`.
 *
 * It returns null until you write it, and the Languages screen shows no warnings.
 */
export function similarity(_a: ArrayLike<number>, _b: ArrayLike<number>): number | null {
  return null
}
