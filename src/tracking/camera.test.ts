import { describe, expect, it } from 'vitest'
import { describeCameraError } from './camera'

describe('describeCameraError', () => {
  it.each([
    ['NotAllowedError', 'blocked'],
    ['NotFoundError', 'missing'],
    ['NotReadableError', 'busy'],
    ['SecurityError', 'insecure'],
    ['SomethingElse', 'unknown'],
  ])('explains %s as %s', (name, expected) => {
    expect(describeCameraError(new DOMException('', name))).toBe(expected)
  })

  it('copes with things that are not errors', () => {
    expect(describeCameraError('oops')).toBe('unknown')
  })
})
