import type { Layer } from './layer'
import { similarity } from './similarity'

/** Signs that are this similar are often mixed up. */
const TOO_SIMILAR = 0.6

/** For every sign: the position of the sign that looks most like it, or null. */
export function lookAlikeSigns({ middle, directions, belongsTo }: Layer): (number | null)[] {
  const size = middle.length
  const rows = belongsTo.map((_, row) => directions.subarray(row * size, (row + 1) * size))
  const result = new Array<number | null>(Math.max(...belongsTo) + 1).fill(null)
  // Similarity is null until the exercise has been done, and then nothing is compared.
  if (rows.length < 2 || similarity(rows[0]!, rows[1]!) === null) return result
  const most = result.map(() => TOO_SIMILAR)
  rows.forEach((row, a) => {
    const sign = belongsTo[a]!
    rows.forEach((other, b) => {
      if (belongsTo[b] === sign) return
      const value = similarity(row, other) ?? 0
      if (value > most[sign]!) [result[sign], most[sign]] = [belongsTo[b]!, value]
    })
  })
  return result
}
