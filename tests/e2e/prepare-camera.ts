import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

/** Crops Google's MediaPipe test photo to a webcam-like 640 x 480 picture. */
export default async function prepareCamera() {
  const photo = await readFile('tests/assets/person.jpg').catch(() => {
    throw new Error('Test photo missing. Run: node scripts/get-assets.mjs --test')
  })
  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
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
  await browser.close()
  await writeFile('tests/assets/person.mjpeg', Buffer.from(picture, 'base64'))
}
