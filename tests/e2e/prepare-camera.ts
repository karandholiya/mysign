import { readFile, writeFile } from 'node:fs/promises'
import { chromium, type Page } from '@playwright/test'

/** Makes three pretend cameras: a still photo of a person, and two real people signing. */
export default async function prepareCameras() {
  const [photo, girl, touch] = await Promise.all(
    ['tests/assets/person.jpg', 'tests/assets/girl.mp4', 'tests/assets/touch.mp4'].map((path) =>
      readFile(path).catch(() => {
        throw new Error(`${path} is missing. Run: node scripts/get-assets.mjs --test`)
      }),
    ),
  )
  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  await writeFile('tests/assets/person.mjpeg', await fromPhoto(page, photo!))
  await writeFile('tests/assets/girl.mjpeg', await fromVideo(page, girl!))
  await writeFile('tests/assets/touch.mjpeg', await fromVideo(page, touch!, 0.2))
  await browser.close()
}

/** Crops Google's MediaPipe test photo to a webcam-like 640 x 480 picture. */
async function fromPhoto(page: Page, photo: Buffer): Promise<Buffer> {
  const picture = await page.evaluate(async (source) => {
    const image = new Image()
    image.src = source
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 480
    const context = canvas.getContext('2d')!
    context.fillStyle = '#b9b5ab'
    context.fillRect(0, 0, 640, 480)
    const scale = 480 / 560 // keep the photo from y = 40 to y = 600
    const width = image.width * scale
    context.drawImage(image, 0, 40, image.width, 560, (640 - width) / 2, 0, width, 480)
    return canvas.toDataURL('image/jpeg', 0.92).split(',')[1]!
  }, `data:image/jpeg;base64,${photo.toString('base64')}`)
  return Buffer.from(picture, 'base64')
}

/**
 * Turns the phone video into 640 x 480 camera pictures at 30 per second. Before and after it,
 * the last picture, with the hands down, stays for a second. Chrome plays it in a loop.
 * `from` skips the first seconds, where the hand still comes from the record button.
 */
async function fromVideo(page: Page, file: Buffer, from = 0): Promise<Buffer> {
  const pictures = await page.evaluate(async ({ source, from }) => {
    const video = document.createElement('video')
    video.muted = true
    video.src = source
    await new Promise((done) => video.addEventListener('loadeddata', done, { once: true }))
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 480
    const context = canvas.getContext('2d')!
    const width = (video.videoWidth / video.videoHeight) * 480
    const result: string[] = []
    for (let time = from + 1 / 60; time < video.duration; time += 1 / 30) {
      video.currentTime = time
      await new Promise((done) => video.addEventListener('seeked', done, { once: true }))
      context.drawImage(video, (640 - width) / 2, 0, width, 480)
      result.push(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]!)
    }
    return result
  }, { source: `data:video/mp4;base64,${file.toString('base64')}`, from })
  const handsDown = Array<string>(30).fill(pictures.at(-1)!)
  const all = [...handsDown, ...pictures, ...handsDown]
  return Buffer.concat(all.map((picture) => Buffer.from(picture, 'base64')))
}
