export interface Ranked {
  /** Position of the sign in the language's list. */
  index: number
  /** From 0 to 1. All chances together add up to 1. */
  chance: number
}

/** Turns the model's raw scores into chances and puts the most likely sign first. */
export function rankSigns(scores: ArrayLike<number>): Ranked[] {
  const highest = Math.max(...Array.from(scores))
  // This formula is called "softmax". Taking off the highest score first avoids huge numbers.
  const weights = Array.from(scores, (score) => Math.exp(score - highest))
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  return weights
    .map((weight, index) => ({ index, chance: weight / total }))
    .sort((a, b) => b.chance - a.chance)
}
