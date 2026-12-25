import type { Ranked } from './chances'

/** How sure the model must be before the app speaks. Measured per language in research/. */
export interface Limits {
  /** Lowest raw score. Low scores mean: this looks like none of the signs I know. */
  score: number
  /** Lowest chance. Low chances mean: this looks like several signs. */
  chance: number
}

export const CHOICES = 3

type Measured = Pick<Ranked, 'chance' | 'score'>

export type Verdict<Guess> =
  /** `others` are the next best guesses, in case this one is wrong. */
  | { sure: true; guess: Guess; others: Guess[] }
  | { sure: false; choices: Guess[] }

/**
 * Decides whether to speak or to ask. The model always has a "best" sign, even for a
 * movement that is no sign at all, so both limits must be passed.
 */
export function judge<Guess extends Measured>(guesses: Guess[], limits: Limits): Verdict<Guess> {
  const [best] = guesses
  if (best && best.score >= limits.score && best.chance >= limits.chance) {
    return { sure: true, guess: best, others: guesses.slice(1, 1 + CHOICES) }
  }
  return { sure: false, choices: guesses.slice(0, CHOICES) }
}
