import { describe, expect, it } from 'vitest'
import { lookAlikes } from './lookAlikes'

const chances = (...list: number[]) => list.map((chance) => ({ chance }))

// Remove `.skip` once you have written lookAlikes.
describe.skip('lookAlikes', () => {
  it('notices two signs with almost the same chance', () => {
    expect(lookAlikes(chances(0.48, 0.45, 0.01))).toBe(true)
  })

  it('sees a clear winner', () => {
    expect(lookAlikes(chances(0.6, 0.2, 0.1))).toBe(false)
  })

  it('is not fooled when nothing fits', () => {
    expect(lookAlikes(chances(0.06, 0.05, 0.05))).toBe(false)
  })

  it('needs two signs to compare', () => {
    expect(lookAlikes(chances(0.9))).toBeNull()
    expect(lookAlikes([])).toBeNull()
  })
})
