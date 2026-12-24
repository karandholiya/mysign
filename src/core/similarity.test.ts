import { describe, expect, it } from 'vitest'
import { similarity } from './similarity'

// Remove `.skip` once you have written similarity.
describe.skip('similarity', () => {
  it('is 1 for the same direction, whatever the length', () => {
    expect(similarity([1, 2, 3], [2, 4, 6])).toBeCloseTo(1)
  })

  it('is 0 for nothing in common and -1 for the opposite', () => {
    expect(similarity([1, 0], [0, 5])).toBeCloseTo(0)
    expect(similarity([1, 2], [-1, -2])).toBeCloseTo(-1)
  })

  it('lies in between for signs that are a bit alike', () => {
    expect(similarity([1, 1], [1, 0])).toBeCloseTo(0.7071)
  })

  it('does not divide by zero', () => {
    expect(similarity([0, 0], [1, 2])).toBe(0)
  })

  it('also works on the numbers of a language pack', () => {
    expect(similarity(Float32Array.of(3, 4), Float32Array.of(3, 4))).toBeCloseTo(1)
  })
})
