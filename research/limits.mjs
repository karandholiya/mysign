// Chooses how sure the American model must be, and checks the choice on other people and signs.
// Usage: node research/limits.mjs <sureness.json> [wanted share of unknown signs that may be spoken]
import { readFileSync } from 'node:fs'

const { known, unknown } = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const allowed = Number(process.argv[3] ?? 0.05)
const signers = [...new Set(known.map((clip) => clip.signer))].sort()
const unknownSigns = [...new Set(unknown.map((clip) => clip.name.split('~')[1]))].sort()
const passes = (clip, limits) =>
  Boolean(clip.top) && clip.score >= limits.score && clip.chance >= limits.chance
const isRight = (clip) => clip.top?.[0] === clip.sign

function measure(limits, clips, others) {
  const share = (list, test) => list.filter(test).length / list.length
  return {
    spokenRight: share(clips, (c) => passes(c, limits) && isRight(c)),
    spokenWrong: share(clips, (c) => passes(c, limits) && !isRight(c)),
    askedWithRight: share(clips, (c) => !passes(c, limits) && c.top?.includes(c.sign)),
    unknownSpoken: share(others, (c) => passes(c, limits)),
  }
}

/** The limits that speak most right words, while few unknown signs are spoken. */
function choose(clips, others) {
  let best = null
  for (let score = 0; score <= 10; score += 0.1) {
    for (let chance = 0; chance <= 0.95; chance += 0.05) {
      const result = measure({ score, chance }, clips, others)
      if (result.unknownSpoken > allowed) continue
      const value = result.spokenRight - 3 * result.spokenWrong // a wrong word is worse than a question
      if (!best || value > best.value) best = { score, chance, value }
    }
  }
  return { score: Number(best.score.toFixed(1)), chance: Number(best.chance.toFixed(2)) }
}
const show = (result) =>
  Object.entries(result).map(([name, value]) => `${name} ${(100 * value).toFixed(1)}%`).join(', ')

console.log(`${known.length} American clips, ${unknown.length} clips of ${unknownSigns.length} unknown signs`)
console.log('no limits:', show(measure({ score: -99, chance: 0 }, known, unknown)))
const totals = []
for (const half of [0, 1]) {
  const chosen = choose(
    known.filter((c) => signers.indexOf(c.signer) % 2 === half),
    unknown.filter((c) => unknownSigns.indexOf(c.name.split('~')[1]) % 2 === half),
  )
  const clips = known.filter((c) => signers.indexOf(c.signer) % 2 !== half)
  const others = unknown.filter((c) => unknownSigns.indexOf(c.name.split('~')[1]) % 2 !== half)
  const result = measure(chosen, clips, others)
  totals.push([result, clips.length, others.length])
  console.log(`limits from half ${half + 1} ${JSON.stringify(chosen)}, checked on the other half:`, show(result))
}
const mean = {}
for (const name of Object.keys(totals[0][0])) {
  const place = name === 'unknownSpoken' ? 2 : 1
  const sum = totals.reduce((s, t) => s + t[place], 0)
  mean[name] = totals.reduce((s, t) => s + t[0][name] * t[place], 0) / sum
}
console.log('fair result (every clip judged with limits from other people and signs):', show(mean))
const final = choose(known, unknown)
console.log('limits for the app, from all clips:', JSON.stringify(final), show(measure(final, known, unknown)))
