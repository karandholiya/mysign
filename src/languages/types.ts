import type { Limits } from '../core/judge'
import type { Layer } from '../core/layer'

export interface Sign {
  /** Shown on the screen. */
  text: string
  /** Spoken instead of `text`, when that would sound strange. */
  say?: string
}

/** Everything the app needs to know about one sign language. */
export interface SignLanguage {
  id: string
  /** The name of the language, in both languages of the interface. */
  name: { en: string; fr: string }
  /** Language of the words, such as "en-US". */
  speech: string
  /** The app only speaks when the model is at least this sure. Otherwise it asks. */
  limits: Limits
  signs: Sign[]
  /** How often the right word came first, or among the first three, in a test with new recordings. */
  tested?: { right: number; top3: number }
  /** Who made the recordings, and under which licence. */
  credit: string
  /** Turns the model's summary of a movement into scores. American has none: the model itself is American. */
  layer: Layer | null
  /** Signs that are easily mixed up, and the sign that they look like. With a layer, the app finds them itself. */
  twins?: Record<string, string>
}
