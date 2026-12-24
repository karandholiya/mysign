import { describe, expect, it } from 'vitest'
import { pickSome, scoreTest, type Attempt } from './testScore'

const attempt = (wanted: string | null, spoke: boolean, ...answers: string[]): Attempt => ({
  wanted,
  spoke,
  answers,
})

describe('scoreTest', () => {
  it('puts every attempt in exactly one group', () => {
    const score = scoreTest([
      attempt('water', true, 'water'),
      attempt('bird', true, 'duck'),
      attempt('aunt', false, 'not', 'aunt', 'gum'),
      attempt('time', false, 'yes', 'no', 'can'),
      attempt(null, true, 'nose'),
      attempt(null, false, 'gum', 'nose', 'eye'),
      attempt(null, false, 'gum', 'nose', 'eye'),
    ])
    expect(score).toEqual({
      right: { count: 1, total: 4 },
      wrong: { count: 1, total: 4 },
      offered: { count: 1, total: 4 },
      missed: { count: 1, total: 4 },
      spokeForNothing: { count: 1, total: 3 },
    })
  })

  it('does not invent results without attempts', () => {
    expect(scoreTest([]).right).toEqual({ count: 0, total: 0 })
  })
})

describe('pickSome', () => {
  it('never picks the same item twice', () => {
    const picked = pickSome([1, 2, 3, 4, 5], 5)
    expect(picked.toSorted()).toEqual([1, 2, 3, 4, 5])
  })

  it('gives everything when there is not enough', () => {
    expect(pickSome(['a'], 10)).toEqual(['a'])
    expect(pickSome([], 10)).toEqual([])
  })
})
