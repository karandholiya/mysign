/** Makes a word simple for the search, so that "ete" finds "Été" and "soeur" finds "sœur". */
export function simplify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD') // splits "é" into "e" and a loose accent
    .replace(/\p{Diacritic}/gu, '')
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')
    .replaceAll('’', "'")
    .replace(/\s+/g, ' ')
    .trim()
}
