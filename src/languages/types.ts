export interface Sign {
  /** Shown on the screen. */
  text: string
  /** Spoken instead of `text`, when that would sound strange. */
  say?: string
}

/** Everything the app needs to know about one sign language. */
export interface SignLanguage {
  id: 'american'
  /** File name in public/signs/. */
  model: string
  /** Language of the spoken words, such as "en-US". */
  speech: string
  signs: Sign[]
}
