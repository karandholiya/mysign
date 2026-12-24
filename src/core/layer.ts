/**
 * One small layer on top of the shared model. This is all that a new language adds.
 *
 * It squeezes the model's summary of a movement into fewer numbers, chosen so that signs
 * differ as much as possible and people as little as possible. Every sign is a direction in
 * that small space. The sign whose direction is closest to the movement fits best.
 */
export interface Layer {
  /** How to squeeze: for every small number, how much each number of the summary counts. */
  squeeze: Float32Array
  /** The middle of all signs in the small space. */
  middle: Float32Array
  /** The direction of every sign, one after another. Each has length 1. */
  directions: Float32Array
}

/** Makes the difference between signs large enough for `rankSigns`. Chosen in research/. */
export const SHARPNESS = 12

/** Gives one raw score per sign: the similarity (-1 to 1) times SHARPNESS. */
export function applyLayer({ squeeze, middle, directions }: Layer, summary: Float32Array): Float32Array {
  const size = middle.length
  if (squeeze.length !== size * summary.length) {
    throw new Error('This language was made for another model')
  }
  const movement = middle.map((start, i) => {
    let sum = -start
    const row = i * summary.length
    for (let j = 0; j < summary.length; j++) sum += squeeze[row + j]! * summary[j]!
    return sum
  })
  const length = Math.hypot(...movement) || 1
  return Float32Array.from({ length: directions.length / size }, (_, sign) => {
    let sum = 0
    for (let i = 0; i < size; i++) sum += directions[sign * size + i]! * movement[i]!
    return (SHARPNESS * sum) / length
  })
}
