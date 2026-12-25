import { describe, expect, it } from 'vitest'
import { judge } from './judge'

const limits = { score: 7, chance: 0.5 }
const guess = (name: string, score: number, chance: number) => ({ name, score, chance })

describe('judge', () => {
  it('is sure of a clear sign', () => {
    const girl = guess('girl', 9, 0.95)
    expect(judge([girl, guess('boy', 2, 0.01)], limits)).toEqual({
      sure: true,
      guess: girl,
      others: [guess('boy', 2, 0.01)],
    })
  })

  it('asks when two signs look alike', () => {
    const guesses = [guess('wake', 8, 0.48), guess('awake', 7.9, 0.45), guess('eye', 3, 0.01)]
    expect(judge(guesses, limits)).toEqual({ sure: false, choices: guesses })
  })

  it('asks about a movement that fits no sign, even when one sign fits it best', () => {
    expect(judge([guess('nose', 4, 0.8), guess('gum', 1, 0.04)], limits).sure).toBe(false)
  })

  it('offers at most three choices', () => {
    const guesses = Array.from({ length: 250 }, (_, i) => guess(`sign ${i}`, 1, 0.004))
    expect(judge(guesses, limits)).toEqual({ sure: false, choices: guesses.slice(0, 3) })
  })

  it('is never sure without an answer from the model', () => {
    expect(judge([], limits)).toEqual({ sure: false, choices: [] })
  })
})
