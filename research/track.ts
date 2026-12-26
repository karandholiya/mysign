import {
  ALL_FORMATS,
  BlobSource,
  Input,
  VideoSampleSink,
  type InputVideoTrack,
  type VideoSample,
} from 'mediabunny'
import { SignDetector } from '../src/core/signDetector'
import type { TrackedFrame } from '../src/core/types'
import { loadTracker } from '../src/tracking/tracker'
import { packClip } from './clipFile'

/** The app asks the camera for 640 x 480, so clips are shrunk to the same number of pixels. */
const PIXELS = 640 * 480

let clock = 0

/** Opened with #cpu, this page leaves the graphics chip to others. */
const start = () => loadTracker(location.hash !== '#cpu')

interface Area {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Follows a whole video, image by image, with the app's own tracker.
 *
 * `shoulders` is for people who stand far away: the video is cut to a 4:3 area around the
 * signer, this many shoulder widths wide, which is what a webcam on a desk would see.
 * `every` is for slow devices: 3 means that the tracker gets only every third image.
 */
async function trackClip(address: string, shoulders = 0, every = 1) {
  const tracker = await start()
  await forgetLastClip()

  const file = await (await fetch(address)).blob()
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) })
  const track = await input.getPrimaryVideoTrack()
  if (!track) throw new Error('No video in this file')
  const area = await findSigner(track, shoulders)
  const scale = Math.min(1, Math.sqrt(PIXELS / (area.width * area.height)))
  const canvas = new OffscreenCanvas(Math.round(area.width * scale), Math.round(area.height * scale))
  const context = canvas.getContext('2d')!

  const begin = clock
  const images: TrackedFrame[] = []
  let count = 0
  for await (const sample of new VideoSampleSink(track).samples()) {
    if (count++ % every) {
      sample.close()
      continue
    }
    drawArea(sample, context, area)
    clock = Math.max(clock + 1, begin + sample.timestamp * 1000)
    sample.close()
    images.push(await tracker.track(canvas.transferToImageBitmap(), clock))
  }
  input.dispose()
  return {
    data: toBase64(packClip(images)),
    images: images.length,
    seconds: Number(((clock - begin) / 1000).toFixed(2)),
    codec: track.codec,
    size: `${track.displayWidth}x${track.displayHeight}`,
    withHand: images.filter(({ leftHand, rightHand }) => leftHand || rightHand).length,
    withFace: images.filter(({ face }) => face).length,
  }
}

function drawArea(sample: VideoSample, context: OffscreenCanvasRenderingContext2D, area: Area) {
  const { width, height } = context.canvas
  const scale = width / area.width
  context.fillRect(0, 0, width, height)
  sample.draw(
    context,
    -area.x * scale,
    -area.y * scale,
    sample.displayWidth * scale,
    sample.displayHeight * scale,
  )
}

async function findSigner(track: InputVideoTrack, shoulders: number): Promise<Area> {
  const whole = { x: 0, y: 0, width: track.displayWidth, height: track.displayHeight }
  if (!shoulders) return whole
  const tracker = await start()
  const canvas = new OffscreenCanvas(960, Math.round((960 * whole.height) / whole.width))
  for await (const sample of new VideoSampleSink(track).samples()) {
    drawArea(sample, canvas.getContext('2d')!, whole)
    sample.close()
    const { body } = await tracker.track(canvas.transferToImageBitmap(), (clock += 40))
    if (!body) continue
    await forgetLastClip(1)
    const [nose, left, right] = [body[0]!, body[11]!, body[12]!]
    const shoulderWidth = Math.hypot(
      (left.x - right.x) * whole.width,
      (left.y - right.y) * whole.height,
    )
    const width = shoulders * shoulderWidth
    return {
      x: ((left.x + right.x) / 2) * whole.width - width / 2,
      y: nose.y * whole.height - 0.9 * shoulderWidth, // room for hands above the head
      width,
      height: width * 0.75,
    }
  }
  throw new Error('No person found')
}

/**
 * The video as webcam pictures: 640 x 480, 30 per second, cut to the signer.
 * Without `shoulders` the whole video is shown, with black at the sides.
 * `rest` is a picture with the hands down, to show before and after the sign.
 */
async function webcamPictures(address: string, shoulders: number) {
  const file = await (await fetch(address)).blob()
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) })
  const track = await input.getPrimaryVideoTrack()
  if (!track) throw new Error('No video in this file')
  const { displayWidth: width, displayHeight: height } = track
  const area = shoulders
    ? await findSigner(track, shoulders)
    : { x: (width - height / 0.75) / 2, y: 0, width: height / 0.75, height }
  const canvas = new OffscreenCanvas(640, 480)
  const length = await track.computeDuration()
  const times = Array.from({ length: Math.floor(length * 30) }, (_, i) => i / 30)
  const pictures: string[] = []
  const opening: ImageBitmap[] = []
  let ending: ImageBitmap[] = []
  for await (const sample of new VideoSampleSink(track).samplesAtTimestamps(times)) {
    if (!sample) continue
    drawArea(sample, canvas.getContext('2d')!, area)
    sample.close()
    if (opening.length < 5) opening.push(await createImageBitmap(canvas))
    ending = [...ending, await createImageBitmap(canvas)].slice(-5)
    const picture = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 })
    pictures.push(toBase64(await picture.arrayBuffer()))
  }
  input.dispose()

  // Some videos stop while the hands are still up. Then nobody is in the picture for a moment.
  canvas.getContext('2d')!.fillRect(0, 0, 640, 480)
  const empty = toBase64(await (await canvas.convertToBlob({ type: 'image/jpeg' })).arrayBuffer())
  const [first, last] = [await areHandsDown(opening), await areHandsDown(ending)]
  return { pictures, rest: last ? pictures.at(-1)! : first ? pictures[0]! : empty }
}

/** One picture is not enough: a fast hand is a blur, and only the pictures next to it show that it is there. */
async function areHandsDown(pictures: ImageBitmap[]): Promise<boolean> {
  const tracker = await start()
  await forgetLastClip(1)
  const detector = new SignDetector()
  let raised = false
  for (const picture of [pictures[0]!, ...pictures]) {
    const image = await tracker.track(picture, (clock += 40))
    if (detector.add(image).phase !== 'waiting' || hasRaisedArm(image)) raised = true
  }
  return !raised
}

/** A fast hand is only a blur, so the hand tracker does not find it. The arm still shows it. */
function hasRaisedArm({ body }: TrackedFrame): boolean {
  return [[13, 15], [14, 16]].some(([elbow, wrist]) => {
    const [from, to] = [body?.[elbow!], body?.[wrist!]]
    return !!from && !!to && to.visibility > 0.5 && to.y < from.y
  })
}

/** Empty pictures make the trackers let go of the previous person. */
async function forgetLastClip(pictures = 3) {
  const tracker = await start()
  const blank = new OffscreenCanvas(480, 640)
  blank.getContext('2d')!.fillRect(0, 0, 480, 640)
  for (let i = 0; i < pictures; i++) {
    clock += 500
    await tracker.track(blank.transferToImageBitmap(), clock)
    blank.getContext('2d')!.fillRect(0, 0, 480, 640)
    await new Promise((done) => setTimeout(done, 40)) // the face runs alongside
  }
  clock += 500
}

function toBase64(buffer: ArrayBuffer): string {
  let text = ''
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < bytes.length; i += 32768) {
    text += String.fromCharCode(...bytes.subarray(i, i + 32768))
  }
  return btoa(text)
}

Object.assign(window, { trackClip, webcamPictures, start })
