import { describe, expect, it } from 'vitest'
import { search } from './search'

const words = ['Water', 'thank you', 'Bird', 'blue']

describe('search', () => {
  it('shows every word in alphabetical order when nothing is typed', () => {
    expect(search(words, '', 'en')).toEqual(['Bird', 'blue', 'thank you', 'Water'])
  })

  it('finds a part of a word, whatever the capital letters', () => {
    expect(search(words, ' WAT', 'en')).toEqual(['Water'])
    expect(search(words, 'b', 'en')).toEqual(['Bird', 'blue'])
  })

  it('can find nothing', () => {
    expect(search(words, 'zebra', 'en')).toEqual([])
  })
})
