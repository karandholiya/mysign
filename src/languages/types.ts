import type { Limits } from '../core/judge'

export interface Sign {
  /** Shown on the screen. */
  text: string
  /** Spoken instead of `text`, when that would sound strange. */
  say?: string
}

/** Everything the app needs to know about one sign language. */
export interface SignLanguage {
  id: 'american'
  /** Language of the spoken words, such as "en-US". */
  speech: string
  /** The app only speaks when the model is at least this sure. Otherwise it asks. */
  limits: Limits
  signs: Sign[]
}
