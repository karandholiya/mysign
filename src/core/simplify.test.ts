import { describe, expect, it } from 'vitest'
import { simplify } from './simplify'

// Remove `.skip` once you have written simplify.
describe.skip('simplify', () => {
  it('ignores capital letters', () => {
    expect(simplify('TV')).toBe('tv')
  })

  it('ignores accents', () => {
    expect(simplify('Été')).toBe('ete')
    expect(simplify('garçon')).toBe('garcon')
  })

  it('cleans up spaces', () => {
    expect(simplify('  thank   you ')).toBe('thank you')
  })
})
