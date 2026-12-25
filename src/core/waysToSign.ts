/**
 * Some words are signed in several ways. A language pack says for every sign which word it belongs
 * to. This counts the signs of every word: [0, 1, 1] becomes [1, 2].
 */
export function waysToSign(belongsTo: number[]): number[] {
  const ways: number[] = []
  for (const word of belongsTo) ways[word] = (ways[word] ?? 0) + 1
  return ways
}
