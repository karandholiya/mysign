import { describe, expect, it } from 'vitest'
import { marginOfError } from './marginOfError'

// Remove `.skip` once you have written marginOfError.
describe.skip('marginOfError', () => {
  it('is about 9% for 70 of 100', () => {
    expect(marginOfError(70, 100)).toBeCloseTo(0.0898, 3)
  })

  it('gets smaller with more attempts', () => {
    expect(marginOfError(7, 10)!).toBeGreaterThan(marginOfError(700, 1000)!)
  })

  it('says nothing without attempts', () => {
    expect(marginOfError(0, 0)).toBeNull()
  })
})
