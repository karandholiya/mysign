/**
 * YOUR TURN (exercise of stage 6, explained in LEARN.md).
 *
 * Tell whether the other person asked a question, so that the captions can mark it: the
 * reader then knows that an answer is expected.
 *
 * - a line that ends with a question mark is a question. Spaces after it do not matter
 * - speech recognition often forgets the question mark, so an English line that starts
 *   with one of these words is a question too: who, what, where, when, why, how, which,
 *   do, does, did, is, are, can, could, would, will
 * - capital letters make no difference: "Where is it" and "where is it" are the same
 * - "however" starts with "how", but it is not a question. Look at whole words
 * - an empty line: false
 *
 * To check your work: npm run exercise isQuestion
 *
 * The app already works without it: its own version is in src/core/isQuestion.ts. Look there afterwards.
 */
export function isQuestion(_line: string): boolean | null {
  return null
}
