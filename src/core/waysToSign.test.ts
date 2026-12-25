import { describe, expect, it } from 'vitest'
import { waysToSign } from './waysToSign'

// Remove `.skip` once you have written waysToSign.
describe.skip('waysToSign', () => {
  it('counts the signs of every word', () => {
    expect(waysToSign([0, 1, 1])).toEqual([1, 2])
  })

  it('does not need the words in order', () => {
    expect(waysToSign([2, 0, 1, 0, 0])).toEqual([3, 1, 1])
  })

  it('works when every word has one sign, and when there are none', () => {
    expect(waysToSign([0, 1, 2])).toEqual([1, 1, 1])
    expect(waysToSign([])).toEqual([])
  })
})
