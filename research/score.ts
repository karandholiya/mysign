import { SignDetector } from '../src/core/signDetector'
import type { TrackedFrame } from '../src/core/types'
import { american } from '../src/languages/american'
import { askModel, loadRecogniser } from '../src/recognition/recogniser'
import { unpackClip } from './clipFile'
import { mirror } from './mirror'

/** Finds the signs in a clip exactly like the Talk screen does. */
function cutLikeTheApp(images: TrackedFrame[]): TrackedFrame[][] {
  const detector = new SignDetector()
  const signs: TrackedFrame[][] = []
  const last = images.at(-1)
  if (!last) return signs
  // A clip often stops while the hands are still up. In the app they would go down next.
  const after = Array.from({ length: 20 }, (_, i) => ({
    ...last,
    time: last.time + (i + 1) * 33,
    leftHand: null,
    rightHand: null,
    body: null,
  }))
  for (const image of [...images, ...after]) {
    const { sign } = detector.add(image)
    if (sign) signs.push(sign)
  }
  return signs
}

/** Every sign of the language with its chance, best first, for the whole clip and as cut by the app. */
async function scoreClip(address: string) {
  const recogniser = await loadRecogniser(american)
  const images = unpackClip(await (await fetch(address)).arrayBuffer())
  const answer = async (sign: TrackedFrame[]) =>
    (await recogniser.recognise(sign)).slice(0, 10).map(({ sign, chance }) => ({
      text: sign.text,
      chance: Number(chance.toFixed(4)),
    }))
  const cuts = cutLikeTheApp(images)
  const start = performance.now()
  const whole = await answer(images)
  return {
    images: images.length,
    ms: Math.round(performance.now() - start),
    whole,
    cuts: await Promise.all(cuts.map(async (cut) => ({ images: cut.length, guesses: await answer(cut) }))),
  }
}

/** How sure the model is of the longest movement in a clip, measured in several ways. */
async function sureness(address: string) {
  const recogniser = await loadRecogniser(american)
  const images = unpackClip(await (await fetch(address)).arrayBuffer())
  const cut = cutLikeTheApp(images).toSorted((a, b) => b.length - a.length)[0]
  if (!cut) return null
  const guesses = await recogniser.recognise(cut)
  const [first, second] = [guesses[0]!, guesses[1]!]
  const total = guesses.reduce((sum, { score }) => sum + Math.exp(score - first.score), 0)
  return {
    images: cut.length,
    top: guesses.slice(0, 3).map(({ sign }) => sign.text),
    chance: first.chance,
    margin: first.chance - second.chance,
    score: first.score,
    energy: first.score + Math.log(total),
  }
}

/**
 * The model's summary of the longest movement in a clip, as made and mirrored. Other
 * languages learn from these numbers.
 */
async function summarise(address: string) {
  const images = unpackClip(await (await fetch(address)).arrayBuffer())
  const cuts = cutLikeTheApp(images)
  const sign = cuts.toSorted((a, b) => b.length - a.length)[0] ?? images
  const [asMade, mirrored] = await Promise.all([askModel(sign), askModel(mirror(sign))])
  return {
    found: cuts.length,
    summaries: [...asMade.summary, ...mirrored.summary],
  }
}

Object.assign(window, { scoreClip, sureness, summarise, words: american.signs.map(({ text }) => text) })
