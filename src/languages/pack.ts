import { MOVEMENT_SIZE } from '../core/movement'
import type { SignLanguage } from './types'

/**
 * A language pack is one file:
 *
 *   8 bytes    "MYSIGN01"
 *   4 bytes    length of the description
 *   ...        the description: name, signs, limits, credit, and which direction of the layer
 *              belongs to which sign (JSON, filled up with spaces)
 *   ...        the layer: squeeze, middle, directions (32-bit numbers)
 */
const START = 'MYSIGN01'
/** A movement is described by 1152 numbers of the shared model, and by the places and shapes of the hands. */
export const SUMMARY_SIZE = 1152 + MOVEMENT_SIZE
const MOST_SIGNS = 10_000
const LARGEST_SPACE = 1000

export type PackLanguage = SignLanguage & { layer: NonNullable<SignLanguage['layer']> }

export function writePack({ layer, ...description }: PackLanguage): ArrayBuffer {
  const { squeeze, middle, directions, belongsTo } = layer
  const json = new TextEncoder().encode(
    JSON.stringify({ ...description, size: middle.length, belongsTo }),
  )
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
  const { size, belongsTo, ...description } = checkDescription(
    JSON.parse(new TextDecoder().decode(bytes.subarray(12, 12 + length))),
  )

  const lengths = [size * SUMMARY_SIZE, size, size * belongsTo.length] as const
  if (file.byteLength !== 12 + length + (lengths[0] + lengths[1] + lengths[2]) * 4) {
    throw new Error('This pack is damaged')
  }
  const numbers = new Float32Array(file, 12 + length)
  if (!numbers.every(Number.isFinite)) throw new Error('This pack is damaged')
  const layer = {
    squeeze: numbers.subarray(0, lengths[0]),
    middle: numbers.subarray(lengths[0], lengths[0] + lengths[1]),
    directions: numbers.subarray(lengths[0] + lengths[1]),
    belongsTo,
  }
  return { ...description, layer }
}

type Description = Omit<SignLanguage, 'layer'> & { size: number; belongsTo: number[] }

function checkDescription(found: unknown): Description {
  const { id, name, speech, limits, signs, credit, tested, size, belongsTo } = (found ?? {}) as Record<string, any>
  const isText = (value: unknown, longest = 200): value is string =>
    typeof value === 'string' && value.trim() !== '' && value.length <= longest
  const isShare = (value: unknown) => typeof value === 'number' && value >= 0 && value <= 1
  const isGood =
    isText(id, 60) &&
    /^[a-z0-9-]+$/.test(id) &&
    isText(name?.en) &&
    isText(name?.fr) &&
    isText(speech, 20) &&
    isText(credit, 2000) &&
    (tested === undefined || (isShare(tested?.right) && isShare(tested?.top3))) &&
    Number.isInteger(size) &&
    size > 0 &&
    size <= LARGEST_SPACE &&
    Number.isFinite(limits?.score) &&
    Number.isFinite(limits?.chance) &&
    Array.isArray(signs) &&
    signs.length > 0 &&
    signs.length <= MOST_SIGNS &&
    signs.every((sign) => isText(sign?.text) && (sign.say === undefined || isText(sign.say))) &&
    Array.isArray(belongsTo) &&
    belongsTo.length <= MOST_SIGNS &&
    belongsTo.every((sign) => Number.isInteger(sign) && sign >= 0 && sign < signs.length) &&
    new Set(belongsTo).size === signs.length // every sign has at least one direction
  if (!isGood) throw new Error('The description of this pack is not complete')
  return {
    size,
    belongsTo,
    id,
    name: { en: name.en, fr: name.fr },
    speech,
    limits: { score: limits.score, chance: limits.chance },
    credit,
    ...(tested && { tested: { right: tested.right, top3: tested.top3 } }),
    signs: signs.map(({ text, say }: { text: string; say?: string }) => (say ? { text, say } : { text })),
  }
}
