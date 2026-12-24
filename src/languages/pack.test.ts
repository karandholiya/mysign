import { describe, expect, it } from 'vitest'
import { readPack, SUMMARY_SIZE, writePack, type PackLanguage } from './pack'

const language: PackLanguage = {
  id: 'test-language',
  name: { en: 'Test Sign Language', fr: 'Langue des signes de test' },
  speech: 'fr-FR',
  limits: { score: 3.5, chance: 0.4 },
  credit: 'Made up for a test',
  signs: [{ text: 'été' }, { text: 'he / she', say: 'he or she' }],
  layer: {
    squeeze: Float32Array.from({ length: 3 * SUMMARY_SIZE }, (_, i) => i / 7),
    middle: Float32Array.of(0.5, -2, 1),
    directions: Float32Array.of(1, 0, 0, 0, 0, 1),
  },
}

describe('language packs', () => {
  it('comes back exactly as it was saved', () => {
    expect(readPack(writePack(language))).toEqual(language)
  })

  it('refuses other files and damaged packs', () => {
    expect(() => readPack(new TextEncoder().encode('{"hello": "world"}').buffer)).toThrow('not a MySign')
    expect(() => readPack(writePack(language).slice(0, -4))).toThrow('damaged')
    expect(() => readPack(new ArrayBuffer(0))).toThrow()
  })

  it('refuses numbers that would break the recognition', () => {
    const middle = Float32Array.of(0.5, NaN, 1)
    const file = writePack({ ...language, layer: { ...language.layer, middle } })
    expect(() => readPack(file)).toThrow('damaged')
  })

  it.each([
    { id: '../secret' },
    { name: { en: 'Only English' } },
    { signs: [] },
    { signs: [{ text: 5 }, { text: 'two' }] },
    { limits: { score: 'high', chance: 0.4 } },
  ])('refuses the description %j', (change) => {
    const file = writePack({ ...language, ...change } as PackLanguage)
    expect(() => readPack(file)).toThrow()
  })
})
