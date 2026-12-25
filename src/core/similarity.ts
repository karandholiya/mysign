/**
 * How much two lists of numbers point in the same direction: 1 is the same direction, 0 is nothing
 * in common, -1 is the opposite. This is called "cosine similarity".
 */
export function similarity(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let [both, first, second] = [0, 0, 0]
  for (let i = 0; i < a.length; i++) {
    both += a[i]! * b[i]!
    first += a[i]! ** 2
    second += b[i]! ** 2
  }
  return first > 0 && second > 0 ? both / Math.sqrt(first * second) : 0
}
