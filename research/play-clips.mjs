// Plays videos of real signers as the camera of the built app, and shows what the app does.
//
// Usage: node research/play-clips.mjs <folder with zips> <language id> <clip id>...
// The app must be running: npm run preview. The pictures are deleted afterwards.
// Every video is played in a loop, ROUNDS=3 times.
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { listZip, readZipped } from './zip.mjs'

const ROUNDS = Number(process.env.ROUNDS ?? 3)
const [folder, language, ...wanted] = process.argv.slice(2)
const entries = []
for (const name of (await readdir(folder)).filter((name) => name.endsWith('.zip'))) {
  entries.push(...(await listZip(join(folder, name))))
}
const server = await createServer({ server: { port: Number(process.env.PORT ?? 4189), strictPort: true, hmr: false, watch: null }, logLevel: 'silent' })
await server.listen()
const temporary = await mkdtemp(join(tmpdir(), 'mysign-'))

for (const id of wanted) {
  const entry = entries.find(({ name }) => name.replace(/\.\w+$/, '').replaceAll('/', '~') === id)
  if (!entry) {
    console.log(`${id}: not found`)
    continue
  }
  const maker = await chromium.launch({ channel: 'chrome' })
  const page = await maker.newPage()
  await page.route('**/clip', async (route) => route.fulfill({ body: await readZipped(entry), contentType: 'video/mp4' }))
  await page.goto(`http://localhost:${server.config.server.port}/research/track.html`)
  await page.waitForFunction(() => 'webcamPictures' in window)
  const pictures = await page.evaluate(() => window.webcamPictures('/clip', 3.8))
  await maker.close()
  const still = (picture) => Array(30).fill(picture)
  const film = [...still(pictures[0]), ...pictures, ...still(pictures.at(-1))]
  const file = join(temporary, 'camera.mjpeg')
  await writeFile(file, Buffer.concat(film.map((picture) => Buffer.from(picture, 'base64'))))

  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${file}`],
  })
  const app = await browser.newPage({ permissions: ['camera'], viewport: { width: 1280, height: 900 }, locale: 'en-GB' })
  await app.addInitScript((id) => localStorage.setItem('mysign.sign-language', id), language)
  await app.goto('http://localhost:4173/#/talk')
  // The film repeats. The first round can start in the middle of the sign, so look at several.
  const answers = []
  for (let round = 0; round < ROUNDS; round++) {
    const answer = app.locator('.board__word, .choice > span')
    const found = await answer.first().waitFor({ timeout: 60_000 }).then(() => true, () => false)
    if (!found) break
    const asked = (await app.locator('.choice').count()) > 0
    const texts = (await answer.allInnerTexts()).map((text) => text.trim())
    answers.push(`${asked ? 'asks' : 'says'} ${texts.join(' / ')}`)
    if (round < ROUNDS - 1) {
      await app.getByRole('button', { name: asked ? 'None of these' : 'Clear' }).click()
    }
  }
  console.log(`${id}: ${answers.join(', then ') || 'nothing'}`)
  if (process.env.PICTURES) await app.screenshot({ path: join(process.env.PICTURES, `${id}.png`) })
  await browser.close()
}
await rm(temporary, { recursive: true })
await server.close()
