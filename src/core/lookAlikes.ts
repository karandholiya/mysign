import type { Ranked } from './chances'

/**
 * YOUR TURN (stage 3 exercise, explained in LEARN.md).
 *
 * When the app is not sure, tell whether the reason is two signs that look alike.
 *
 * - `guesses` is sorted: the most likely sign comes first
 * - two signs look alike when their chances differ by less than 0.15
 * - and only when the two together have at least a 0.5 chance. Otherwise the app has no
 *   idea at all, which is something different
 * - fewer than two guesses: null
 *
 * To check your work: in lookAlikes.test.ts change `describe.skip` to `describe`,
 * then run `npm test`.
 *
 * It returns null until you write it, and the Talk screen asks its normal question.
 */
export function lookAlikes(_guesses: Pick<Ranked, 'chance'>[]): boolean | null {
  return null
}
