import { describe, expect, it } from 'vitest'
import { applyLayer, SHARPNESS } from './layer'

describe('applyLayer', () => {
  // Squeezes 3 numbers into 2: the first one, and the last one minus 1.
  const layer = {
    squeeze: Float32Array.of(1, 0, 0, 0, 0, 1),
    middle: Float32Array.of(0, 1),
    directions: Float32Array.of(1, 0, 0, 1, -1, 0), // right, up, left
    belongsTo: [0, 1, 2],
  }

  it('gives the sign that points the same way the highest score', () => {
    const scores = applyLayer(layer, Float32Array.of(5, 99, 1))
    expect([...scores].map((score) => score / SHARPNESS + 0)).toEqual([1, 0, -1])
  })

  it('looks at the direction, not at the size of a movement', () => {
    const small = applyLayer(layer, Float32Array.of(0.1, 0, 1.2))
    const large = applyLayer(layer, Float32Array.of(1, 0, 3))
    small.forEach((score, sign) => expect(score).toBeCloseTo(large[sign]!, 4))
  })

  it('knows words that are signed in several ways', () => {
    const twoWays = { ...layer, belongsTo: [0, 1, 0] } // right and left mean the same
    const scores = applyLayer(twoWays, Float32Array.of(-5, 0, 1))
    expect([...scores].map((score) => score / SHARPNESS + 0)).toEqual([1, 0])
  })

  it('does not break on a movement exactly in the middle', () => {
    expect([...applyLayer(layer, Float32Array.of(0, 0, 1))].every(Number.isFinite)).toBe(true)
  })

  it('refuses a summary of another size', () => {
    expect(() => applyLayer(layer, Float32Array.of(1, 2))).toThrow('another model')
  })
})
