import { simplify } from './simplify'

/** Finds words that contain what the person typed, in alphabetical order. */
export function search(words: string[], typed: string, lang: string): string[] {
  const wanted = simplify(typed)
  return words
    .filter((word) => simplify(word).includes(wanted))
    .sort((a, b) => a.localeCompare(b, lang))
}
