import type { Ranked } from './chances'

/** Chances that are this close are almost the same. */
const CLOSE = 0.15
/** Two signs must have at least this chance together. Otherwise nothing fits, which is something else. */
const TOGETHER = 0.5

/**
 * When the app is not sure: is the reason that two signs look alike? In the American test this
 * happened 17 times, and every time the right word was one of the two.
 */
export function lookAlikes([first, second]: Pick<Ranked, 'chance'>[]): boolean {
  if (!first || !second) return false
  return first.chance - second.chance < CLOSE && first.chance + second.chance >= TOGETHER
}
