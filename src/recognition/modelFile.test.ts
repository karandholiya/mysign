import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { exposeSummary, setFrameCount } from './modelFile'

const MODEL = 'public/signs/american.tflite'

// Uses the real model, which `npm run dev` or `npm run build` downloads.
describe.runIf(existsSync(MODEL))('changing the model file', () => {
  const original = new Uint8Array(existsSync(MODEL) ? readFileSync(MODEL) : [])

  it('only touches two numbers to set the number of images', () => {
    const file = original.slice()
    setFrameCount(file, 77)
    const changed = file.reduce((count, byte, i) => count + (byte === original[i] ? 0 : 1), 0)
    expect(changed).toBeGreaterThan(0)
    expect(changed).toBeLessThanOrEqual(8)
  })

  it('adds the three summaries to the outputs and keeps the original', () => {
    const before = original.slice()
    const file = exposeSummary(original)
    const list = new DataView(file.buffer, Math.ceil(original.length / 4) * 4)
    expect(list.getUint32(0, true)).toBe(4) // the scores and three summaries
    expect(original).toEqual(before)
  })

  it('refuses a file that is not the model it knows', () => {
    expect(() => setFrameCount(new Uint8Array(64), 30)).toThrow()
  })
})
