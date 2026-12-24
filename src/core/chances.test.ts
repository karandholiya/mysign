import { describe, expect, it } from 'vitest'
import { rankSigns } from './chances'

describe('rankSigns', () => {
  it('puts the most likely sign first', () => {
    expect(rankSigns([1, 3, 2]).map(({ index }) => index)).toEqual([1, 2, 0])
  })

  it('gives chances that add up to 1', () => {
    const total = rankSigns([5, -2, 0.5, 1]).reduce((sum, { chance }) => sum + chance, 0)
    expect(total).toBeCloseTo(1)
  })

  it('turns a gap of 1 point into a chance about 2.7 times higher', () => {
    const [first, second] = rankSigns([1, 0])
    expect(first!.chance / second!.chance).toBeCloseTo(Math.E)
  })

  it('survives very large scores', () => {
    expect(rankSigns([1000, 0])[0]!.chance).toBeCloseTo(1)
  })
})
