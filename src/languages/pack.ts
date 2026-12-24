import type { SignLanguage } from './types'

/**
 * A language pack is one file:
 *
 *   8 bytes    "MYSIGN01"
 *   4 bytes    length of the description
 *   ...        the description: name, signs, limits, credit (JSON, filled up with spaces)
 *   ...        the layer: squeeze, middle, directions (32-bit numbers)
 */
const START = 'MYSIGN01'
/** The shared model describes a movement with this many numbers. */
export const SUMMARY_SIZE = 1152
const MOST_SIGNS = 10_000
const LARGEST_SPACE = 1000

export type PackLanguage = SignLanguage & { layer: NonNullable<SignLanguage['layer']> }

export function writePack({ layer, ...description }: PackLanguage): ArrayBuffer {
  const { squeeze, middle, directions } = layer
  const json = new TextEncoder().encode(JSON.stringify({ ...description, size: middle.length }))
  const length = Math.ceil(json.length / 4) * 4 // numbers must start at a multiple of 4
  const file = new ArrayBuffer(
    12 + length + squeeze.byteLength + middle.byteLength + directions.byteLength,
  )
  const bytes = new Uint8Array(file)
  bytes.set(new TextEncoder().encode(START))
  new DataView(file).setUint32(8, length, true)
  bytes.fill(32, 12, 12 + length)
  bytes.set(json, 12)
  const numbers = new Float32Array(file, 12 + length)
  numbers.set(squeeze)
  numbers.set(middle, squeeze.length)
  numbers.set(directions, squeeze.length + middle.length)
  return file
}

/** Reads a pack. The file can come from anyone, so everything is checked. */
export function readPack(file: ArrayBuffer): PackLanguage {
  const bytes = new Uint8Array(file)
  if (new TextDecoder().decode(bytes.subarray(0, 8)) !== START) {
    throw new Error('This is not a MySign language pack')
  }
  const length = new DataView(file).getUint32(8, true)
  if (length % 4 !== 0 || 12 + length > file.byteLength) throw new Error('This pack is damaged')
  const { size, ...description } = checkDescription(
    JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + length))),
  )

  const lengths = [size * SUMMARY_SIZE, size, size * description.signs.length] as const
  if (file.byteLength !== 12 + length + (lengths[0] + lengths[1] + lengths[2]) * 4) {
    throw new Error('This pack is damaged')
  }
  const numbers = new Float32Array(file, 12 + length)
  if (!numbers.every(Number.isFinite)) throw new Error('This pack is damaged')
  const layer = {
    squeeze: numbers.subarray(0, lengths[0]),
    middle: numbers.subarray(lengths[0], lengths[0] + lengths[1]),
    directions: numbers.subarray(lengths[0] + lengths[1]),
  }
  return { ...description, layer }
}

function checkDescription(found: unknown): Omit<SignLanguage, 'layer'> & { size: number } {
  const { id, name, speech, limits, signs, credit, size } = (found ?? {}) as Record<string, any>
  const isText = (value: unknown, longest = 200): value is string =>
    typeof value === 'string' && value.trim() !== '' && value.length <= longest
  const isGood =
    isText(id, 60) &&
    /^[a-z0-9-]+$/.test(id) &&
    isText(name?.en) &&
    isText(name?.fr) &&
    isText(speech, 20) &&
    isText(credit, 2000) &&
    Number.isInteger(size) &&
    size > 0 &&
    size <= LARGEST_SPACE &&
    Number.isFinite(limits?.score) &&
    Number.isFinite(limits?.chance) &&
    Array.isArray(signs) &&
    signs.length > 0 &&
    signs.length <= MOST_SIGNS &&
    signs.every((sign) => isText(sign?.text) && (sign.say === undefined || isText(sign.say)))
  if (!isGood) throw new Error('The description of this pack is not complete')
  return {
    size,
    id,
    name: { en: name.en, fr: name.fr },
    speech,
    limits: { score: limits.score, chance: limits.chance },
    credit,
    signs: signs.map(({ text, say }: { text: string; say?: string }) => (say ? { text, say } : { text })),
  }
}
