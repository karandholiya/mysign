/**
 * YOUR TURN (stage 7 exercise, explained in LEARN.md).
 *
 * Make a word simple, so that searching is easy: "ete" should find "Été".
 *
 * - all letters small: "TV" becomes "tv"
 * - no accents: "été" becomes "ete". `normalize('NFD')` splits "é" into "e" and a loose
 *   accent. Then `replace(/\p{Diacritic}/gu, '')` removes the loose accents
 * - no spaces at the start and the end, and only one space between words
 *
 * To check your work: in simplify.test.ts change `describe.skip` to `describe`,
 * then run `npm test`.
 *
 * It returns null until you write it, and the search then only ignores capital letters.
 */
export function simplify(_text: string): string | null {
  return null
}
