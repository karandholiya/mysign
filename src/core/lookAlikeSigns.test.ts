import { describe, expect, it } from 'vitest'
import { lookAlikeSigns } from './lookAlikeSigns'

/** A layer with two numbers per sign. */
const layer = (belongsTo: number[], ...directions: [number, number][]) => ({
  squeeze: new Float32Array(0),
  middle: Float32Array.of(0, 0),
  directions: Float32Array.from(directions.flat()),
  belongsTo,
})

describe('lookAlikeSigns', () => {
  it('finds the most similar sign, and leaves the others alone', () => {
    expect(lookAlikeSigns(layer([0, 1, 2, 3], [1, 0], [0.8, 0.6], [0.95, 0.31], [-1, 0]))).toEqual([
      2,
      2,
      0,
      null,
    ])
  })

  it('does not compare two ways to sign the same word', () => {
    expect(lookAlikeSigns(layer([0, 0, 1], [1, 0], [0.99, 0.14], [0, -1]))).toEqual([null, null])
  })

  it('works with a single sign', () => {
    expect(lookAlikeSigns(layer([0], [1, 0]))).toEqual([null])
  })
})
