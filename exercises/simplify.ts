/**
 * YOUR TURN (exercise of stage 7, explained in LEARN.md).
 *
 * Make a word simple, so that searching is easy: "ete" should find "Été".
 *
 * - all letters small: "TV" becomes "tv"
 * - no accents: "été" becomes "ete". `normalize('NFD')` splits "é" into "e" and a loose
 *   accent. Then `replace(/\p{Diacritic}/gu, '')` removes the loose accents
 * - no spaces at the start and the end, and only one space between words
 *
 * To check your work: npm run exercise simplify
 *
 * The app already works without it: its own version is in src/core/simplify.ts. Look there afterwards.
 */
export function simplify(_text: string): string | null {
  return null
}
