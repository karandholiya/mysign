import { describe, expect, it } from 'vitest'
import { simplify } from './simplify'

describe('simplify', () => {
  it('ignores capital letters', () => {
    expect(simplify('TV')).toBe('tv')
  })

  it('ignores accents, also when they are typed in two parts', () => {
    expect(simplify('Été')).toBe('ete')
    expect(simplify('garçon')).toBe('garcon')
    expect(simplify('e\u0301cole')).toBe('ecole')
  })

  it('knows letters that are not on every keyboard', () => {
    expect(simplify('sœur')).toBe('soeur')
    expect(simplify('aujourd’hui')).toBe("aujourd'hui")
  })

  it('cleans up spaces', () => {
    expect(simplify('  thank   you ')).toBe('thank you')
  })
})
