/**
 * YOUR TURN (stage 8 exercise, explained in LEARN.md).
 *
 * A test with 10 signs says little: 7 of 10 could be luck. Calculate how far the real
 * share may be from the measured one, as a number between 0 and 1.
 *
 * - p is the measured share: count divided by total
 * - the margin is 1.96 times the square root of p times (1 - p) divided by total
 * - no attempts at all (total is 0): return null, because you cannot divide by zero
 *
 * Example: 70 of 100 gives p = 0.7 and a margin of about 0.09. The real share is then
 * probably between 61% and 79%.
 *
 * To check your work: in marginOfError.test.ts change `describe.skip` to `describe`,
 * then run `npm test`.
 *
 * It returns null until you write it, and the Test page shows no margin.
 */
export function marginOfError(_count: number, _total: number): number | null {
  return null
}
