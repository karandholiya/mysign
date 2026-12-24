import { describe, expect, it } from 'vitest'
import { addResults, finish, NO_CAPTIONS } from './captionLog'

const heard = (resultIndex: number, ...results: [string, boolean][]) => ({
  resultIndex,
  results: results.map(([transcript, isFinal]) => ({ isFinal, 0: { transcript } })),
})

describe('captions', () => {
  it('shows words while they are being said, then keeps the finished sentence', () => {
    let captions = addResults(NO_CAPTIONS, heard(0, ['how', false]))
    expect(captions).toEqual({ lines: [], current: 'how' })
    captions = addResults(captions, heard(0, ['how are you', false]))
    expect(captions).toEqual({ lines: [], current: 'how are you' })
    captions = addResults(captions, heard(0, ['How are you?', true]))
    expect(captions).toEqual({ lines: ['How are you?'], current: '' })
  })

  it('does not repeat sentences that it already has', () => {
    let captions = addResults(NO_CAPTIONS, heard(0, ['Hello.', true]))
    captions = addResults(captions, heard(1, ['Hello.', true], [' Sit down.', true]))
    expect(captions.lines).toEqual(['Hello.', 'Sit down.'])
  })

  it('keeps an unfinished sentence when listening stops', () => {
    const captions = addResults(NO_CAPTIONS, heard(0, ['Would you', false], ['like tea', false]))
    expect(finish(captions)).toEqual({ lines: ['Would you like tea'], current: '' })
    expect(finish(NO_CAPTIONS)).toEqual(NO_CAPTIONS)
  })

  it('ignores empty results and forgets very old lines', () => {
    let captions = addResults(NO_CAPTIONS, heard(0, ['  ', true]))
    expect(captions.lines).toEqual([])
    for (let i = 0; i < 120; i++) captions = addResults(captions, heard(0, [`line ${i}`, true]))
    expect(captions.lines).toHaveLength(100)
    expect(captions.lines.at(-1)).toBe('line 119')
  })
})
