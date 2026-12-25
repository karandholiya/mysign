// Makes the pictures for the README. The camera image is hidden, so only the points are shown.
// Usage: run the browser tests once (they make the camera files), start `npm run preview`,
// then: node scripts/take-pictures.mjs
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'

await mkdir('docs', { recursive: true })

async function open(camera, language, route) {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      `--use-file-for-fake-video-capture=${resolve('tests/assets', camera)}`,
    ],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, permissions: ['camera'], locale: 'en-GB' })
  await page.addInitScript((id) => localStorage.setItem('mysign.sign-language', id), language)
  await page.goto(`http://localhost:4173/#/${route}`)
  await page.addStyleTag({ content: '.stage video { visibility: hidden }' })
  return { page, browser }
}
const signing = (page) => page.locator('.talk__camera[data-status=signing]').waitFor({ timeout: 60_000 })
/** Takes some pictures of a sign and keeps the largest file: that one shows the most points. */
const picture = async ({ page, browser }, name, tries = 1) => {
  let best = Buffer.alloc(0)
  for (let i = 0; i < tries; i++) {
    const image = await page.screenshot()
    if (image.length > best.length) best = image
    await page.waitForTimeout(80)
  }
  await writeFile(`docs/${name}.png`, best)
  await browser.close()
  console.log(`docs/${name}.png`)
}

const talk = await open('girl.mjpeg', 'american', 'talk')
await talk.page.locator('.board__word').first().waitFor({ timeout: 60_000 })
await signing(talk.page)
await picture(talk, 'talk', 8)

const notSure = await open('touch.mjpeg', 'american', 'talk')
await notSure.page.locator('.choice').first().waitFor({ timeout: 60_000 })
await signing(notSure.page)
await picture(notSure, 'not-sure', 8)

const languages = await open('girl.mjpeg', 'indian', 'languages')
await languages.page.getByRole('heading', { name: 'Signs in Indian Sign Language' }).waitFor()
await picture(languages, 'languages')

const test = await open('girl.mjpeg', 'american', 'test')
await test.page.locator('.results').waitFor({ timeout: 60_000 })
await signing(test.page)
await picture(test, 'test', 8)

const large = await open('girl.mjpeg', 'american', 'talk')
await large.page.locator('.board__word').first().waitFor({ timeout: 60_000 })
await large.page.getByRole('button', { name: 'Show it large' }).click()
await picture(large, 'large')
