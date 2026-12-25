import { describe, expect, it } from 'vitest'
import { Steady } from './steady'

describe('Steady', () => {
  it('keeps its value during short changes', () => {
    const steady = new Steady('good', 1000)
    expect(steady.add(0, 'good')).toBe('good')
    expect(steady.add(100, 'bad')).toBe('good')
    expect(steady.add(600, 'good')).toBe('good')
    expect(steady.add(700, 'bad')).toBe('good')
    expect(steady.add(1600, 'bad')).toBe('good')
  })

  it('changes after the new value has stayed, and changes back in the same way', () => {
    const steady = new Steady('good', 1000)
    expect(steady.add(5000, 'bad')).toBe('good')
    expect(steady.add(6000, 'bad')).toBe('bad')
    expect(steady.add(6100, 'good')).toBe('bad')
    expect(steady.add(7100, 'good')).toBe('good')
  })
})
