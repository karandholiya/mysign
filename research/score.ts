import { SignDetector } from '../src/core/signDetector'
import type { TrackedFrame } from '../src/core/types'
import { american } from '../src/languages/american'
import { describeSign, loadRecogniser } from '../src/recognition/recogniser'
import { unpackClip } from './clipFile'
import { raiseAndLower } from './raise'

/**
 * Finds the signs in a clip like the Talk screen does. One difference: some clips start with the hands
 * up. The app would ignore such a sign (`cutOff`), but here it counts, as the harder case.
 */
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

/**
 * What a slower device would have seen: only every second or third image.
 * The words are the best guesses for the longest movement. No words when the app finds no movement.
 */
async function scoreSlower(address: string, every: number[]) {
  const recogniser = await loadRecogniser(american)
  const images = unpackClip(await (await fetch(address)).arrayBuffer())
  const answers: string[][] = []
  for (const step of every) {
    const [sign] = cutLikeTheApp(images.filter((_, index) => index % step === 0)).toSorted(longestFirst)
    answers.push(sign ? (await recogniser.recognise(sign)).slice(0, 3).map(({ sign }) => sign.text) : [])
  }
  return answers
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
  const [cut] = cutLikeTheApp(images).toSorted(longestFirst)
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

/** The description of the longest movement in a clip. Other languages learn from these numbers. */
async function summarise(address: string) {
  const images = unpackClip(await (await fetch(address)).arrayBuffer())
  return { found: cutLikeTheApp(images).length, summary: [...(await describeSign(longestCut(images)))] }
}

const longestFirst = (a: TrackedFrame[], b: TrackedFrame[]) => b.length - a.length
const longestCut = (images: TrackedFrame[]) => cutLikeTheApp(images).toSorted(longestFirst)[0] ?? images

/**
 * The same for many clips that follow each other in one file. These clips start and end with the
 * hands up. With `seeds` the hands come up first and go down again, and the app cuts the sign.
 */
async function summariseMany(address: string, sizes: number[], seeds: number[] | null) {
  const file = await (await fetch(address)).arrayBuffer()
  const summaries: number[][] = []
  let at = 0
  for (const [i, size] of sizes.entries()) {
    const images = unpackClip(file.slice(at, at + size))
    const sign = seeds ? longestCut(raiseAndLower(images, seeds[i]!)) : images
    summaries.push([...(await describeSign(sign))])
    at += size
  }
  return summaries
}

Object.assign(window, {
  scoreClip,
  scoreSlower,
  sureness,
  summarise,
  summariseMany,
  words: american.signs.map(({ text }) => text),
})
