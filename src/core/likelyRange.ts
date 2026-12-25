/** The usual choice: a range made this way contains the real share in about 95 of 100 tests. */
const CERTAINTY = 1.96

/**
 * A test with 10 signs says little: 7 of 10 could be luck. Gives the lowest and the highest real
 * share that fit such a result, from 0 to 1. This is called the "Wilson interval". The simpler
 * formula "share ± margin" would promise "100% ± 0%" for 10 of 10, and that is not true.
 */
export function likelyRange(count: number, total: number): { from: number; to: number } | null {
  if (total === 0) return null
  const share = count / total
  const extra = CERTAINTY ** 2 / total
  const middle = (share + extra / 2) / (1 + extra)
  const spread =
    (CERTAINTY * Math.sqrt((share * (1 - share) + extra / 4) / total)) / (1 + extra)
  return { from: Math.max(0, middle - spread), to: Math.min(1, middle + spread) }
}
