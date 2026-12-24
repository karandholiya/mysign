import { simplify } from './simplify'

/** Finds words that contain what the person typed, in alphabetical order. */
export function search(words: string[], typed: string, lang: string): string[] {
  const plain = (text: string) => simplify(text) ?? text.trim().toLowerCase()
  const wanted = plain(typed)
  return words
    .filter((word) => plain(word).includes(wanted))
    .sort((a, b) => a.localeCompare(b, lang))
}
