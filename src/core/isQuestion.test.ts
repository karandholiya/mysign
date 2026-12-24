import { describe, expect, it } from 'vitest'
import { isQuestion } from './isQuestion'

// Remove `.skip` once you have written isQuestion.
describe.skip('isQuestion', () => {
  it('sees a question mark, in any language', () => {
    expect(isQuestion('You are coming?')).toBe(true)
    expect(isQuestion('Tu viens ? ')).toBe(true)
  })

  it('sees a question without a question mark', () => {
    expect(isQuestion('where is the station')).toBe(true)
    expect(isQuestion('Would you like some water')).toBe(true)
  })

  it('leaves other sentences alone', () => {
    expect(isQuestion('The station is over there.')).toBe(false)
    expect(isQuestion('However, it is closed.')).toBe(false)
    expect(isQuestion('')).toBe(false)
  })
})
