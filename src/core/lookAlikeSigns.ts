import type { Layer } from './layer'
import { similarity } from './similarity'

/** Signs that are this similar are often mixed up. */
const TOO_SIMILAR = 0.6

/** For every sign: the position of the sign that looks most like it, or null. */
export function lookAlikeSigns({ middle, directions }: Layer): (number | null)[] {
  const size = middle.length
  const rows = Array.from({ length: directions.length / size }, (_, sign) =>
    directions.subarray(sign * size, (sign + 1) * size),
  )
  // Similarity is null until the exercise has been done, and then nothing is compared.
  if (rows.length < 2 || similarity(rows[0]!, rows[1]!) === null) return rows.map(() => null)
  return rows.map((row, sign) => {
    let best: number | null = null
    let most = TOO_SIMILAR
    rows.forEach((other, index) => {
      const value = index === sign ? 0 : (similarity(row, other) ?? 0)
      if (value > most) [best, most] = [index, value]
    })
    return best
  })
}
