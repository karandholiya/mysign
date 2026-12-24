import { ALL_FORMATS, BlobSource, Input, VideoSampleSink } from 'mediabunny'
import type { TrackedFrame } from '../src/core/types'
import { loadTracker } from '../src/tracking/tracker'
import { packClip } from './clipFile'

/** The app asks the camera for 640 x 480, so clips are shrunk to the same number of pixels. */
const PIXELS = 640 * 480

let clock = 0

/** Opened with #cpu, this page leaves the graphics chip to others. */
const start = () => loadTracker(location.hash === '#cpu' ? ['CPU'] : undefined)

/** Follows a whole video, image by image, with the app's own tracker. */
async function trackClip(address: string) {
  const tracker = await start()
  await forgetLastClip()

  const file = await (await fetch(address)).blob()
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) })
  const track = await input.getPrimaryVideoTrack()
  if (!track) throw new Error('No video in this file')
  const scale = Math.min(1, Math.sqrt(PIXELS / (track.displayWidth * track.displayHeight)))
  const canvas = new OffscreenCanvas(
    Math.round(track.displayWidth * scale),
    Math.round(track.displayHeight * scale),
  )
  const context = canvas.getContext('2d')!

  const begin = clock
  const images: TrackedFrame[] = []
  for await (const sample of new VideoSampleSink(track).samples()) {
    sample.draw(context, 0, 0, canvas.width, canvas.height)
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

/** Empty pictures make the trackers let go of the previous person. */
async function forgetLastClip() {
  const tracker = await start()
  const blank = new OffscreenCanvas(480, 640)
  blank.getContext('2d')!.fillRect(0, 0, 480, 640)
  for (let i = 0; i < 4; i++) {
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

Object.assign(window, { trackClip, start })
