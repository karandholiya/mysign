import { describe, expect, it } from 'vitest'
import { american } from './american'

describe('american', () => {
  it('has the model’s 250 signs, each with its own word', () => {
    expect(american.signs).toHaveLength(250)
    expect(new Set(american.signs.map(({ text }) => text)).size).toBe(250)
  })

  it('keeps the order of the model’s scores', () => {
    const at = (text: string) => american.signs.findIndex((sign) => sign.text === text)
    // Numbers from sign_to_prediction_index_map.json, which came with the model.
    expect([at('TV'), at('hello'), at('thank you'), at('zipper')]).toEqual([0, 113, 214, 249])
  })
})
