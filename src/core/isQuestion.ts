/** Verbs that stand in front of the person in a question: "are you", "did she". */
const VERBS = 'am|is|are|was|were|did|does|can|could|would|will|shall|should|has'
const PERSONS = 'i|you|he|she|it|we|they|there|this|that|these|those|anyone|anybody|someone|everyone|everything'

/** Speech recognition often forgets the question mark. These beginnings give a question away. */
const ENGLISH = [
  new RegExp(`^(${VERBS}|isn't|aren't|wasn't|weren't|didn't|doesn't|can't|couldn't|wouldn't|won't|shouldn't|hasn't) (${PERSONS}|the|your|my|his|her|our|their|any) `),
  /^(do|don't|have|haven't|may|might) (i|you|we|they) /, // not "do the dishes", not "have a nice day"
  /^(who|whose|why) /,
  new RegExp(`^(what|when|where|how) (${VERBS}|do|have) `), // not "when I was young"
  /^(what's|where's|when's|how's|who's) /,
  /^how (many|much|long|far|old|often|about|big|late|soon|well) /,
  /^what (time|day|kind|colour|color|about|else) /,
  /^which (?!(is|was) why|means)/,
]
const FRENCH = [
  /(^| |')est-ce /, // also "qu'est-ce" and "n'est-ce pas"
  /^(qui|où|comment|pourquoi|combien|quoi) /,
  /^(quand|quel|quelle|quels|quelles) (est|sont|était) /,
  /^quelle heure /,
  /\p{L}-(t-)?(je|tu|il|elle|on|ils|elles)( |$)/u, // "viens-tu", "y a-t-il"
  // Many orders end in "-vous" too, such as "asseyez-vous". And "rendez-vous" is no question.
  /(^| )(avez|êtes|pouvez|voulez|savez|allez|faites|connaissez|parlez|aimez|comprenez|pensez|devez|prenez|habitez|cherchez|aviez|étiez|pourriez|voudriez|auriez|seriez)-vous /,
]
/** In Hindi, the question word can stand anywhere. */
const HINDI = /(^| )(क्या|कौन|कहाँ|कहां|कब|क्यों|कैसे|कैसा|कैसी|कितना|कितने|कितनी|किसका|किसकी|किसने|किसे) /

/**
 * Tells whether the other person asked a question. The captions mark it, so that the reader knows
 * that an answer is expected. A wrong mark confuses, so in doubt the answer is no.
 */
export function isQuestion(line: string): boolean {
  const text = line.trim().toLowerCase().replaceAll('’', "'")
  if (/[?？]$/.test(text)) return true
  if (/[.!।]$/.test(text)) return false // the recognition does write punctuation, and chose another one
  // Only the last sentence counts. The space makes the last word complete.
  const last = `${text.split(/[.!?।,]\s+/).at(-1)} `
  if (/[\u0900-\u097f]/.test(last)) return HINDI.test(last) && !/ कि /.test(last)
  return [...ENGLISH, ...FRENCH].some((question) => question.test(last))
}
