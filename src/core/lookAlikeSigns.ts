import type { Layer } from './layer'
import { similarity } from './similarity'

/**
 * Signs that are this similar are often mixed up. In the Indian test, signs above this limit were
 * right in 77%, and all others in 91%.
 */
const TOO_SIMILAR = 0.6
/** Every sign is compared with every other one. With more signs than this, the page would freeze. */
const MOST_SIGNS = 2000

/** For every word: the position of the word whose sign looks most like it, or null. */
export function lookAlikeSigns({ middle, directions, belongsTo }: Layer): (number | null)[] {
  const twins = new Array<number | null>(Math.max(...belongsTo) + 1).fill(null)
  if (belongsTo.length > MOST_SIGNS) return twins
  const size = middle.length
  const rows = belongsTo.map((_, row) => directions.subarray(row * size, (row + 1) * size))
  const most = twins.map(() => TOO_SIMILAR)
  rows.forEach((row, a) => {
    const word = belongsTo[a]!
    rows.forEach((other, b) => {
      if (belongsTo[b] === word) return // another way to sign the same word
      const value = similarity(row, other)
      if (value > most[word]!) [twins[word], most[word]] = [belongsTo[b]!, value]
    })
  })
  return twins
}
