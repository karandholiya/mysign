import { describe, expect, it } from 'vitest'
import { likelyRange } from './likelyRange'

describe('likelyRange', () => {
  it('is wide for a small test, and narrow for a large one', () => {
    // The same numbers as in the tables of statistics books.
    expect(likelyRange(7, 10)!.from).toBeCloseTo(0.397, 3)
    expect(likelyRange(7, 10)!.to).toBeCloseTo(0.892, 3)
    expect(likelyRange(700, 1000)!.from).toBeCloseTo(0.671, 3)
    expect(likelyRange(700, 1000)!.to).toBeCloseTo(0.728, 3)
  })

  it('never promises 100% or 0% after a few attempts', () => {
    expect(likelyRange(10, 10)!.from).toBeCloseTo(0.722, 3)
    expect(likelyRange(10, 10)!.to).toBeCloseTo(1)
    expect(likelyRange(0, 5)!.from).toBe(0)
    expect(likelyRange(0, 5)!.to).toBeCloseTo(0.434, 3)
  })

  it('says nothing without attempts', () => {
    expect(likelyRange(0, 0)).toBeNull()
  })
})
