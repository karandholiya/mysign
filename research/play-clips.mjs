// Plays videos of real signers as the camera of the built app, and counts what the app does.
// This also finds problems that tests on tracked clips cannot see.
//
// Usage: node research/play-clips.mjs <folder with zips or videos> <language id> <clips.json>
//   clips.json: [{ "name": "file name without .mp4", "word": "what is signed" }, ...]
// The app must be running: npm run preview. The pictures are deleted afterwards.
// The person first keeps still for 12 seconds, until the app says "Ready". Then the first answer counts.
// To go faster, start it twice with PORT=4189 PART=1/2 and PORT=4190 PART=2/2.
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { listZip, readZipped } from './zip.mjs'

const [folder, language, clipsFile] = process.argv.slice(2)
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number)
const clips = JSON.parse(await readFile(clipsFile, 'utf8')).filter((_, i) => i % parts === part - 1)
const files = await readdir(folder)
const zipped = []
for (const name of files.filter((name) => name.endsWith('.zip'))) {
  zipped.push(...(await listZip(join(folder, name))))
}
/** People in the zips stand far away, so the video is cut to them: 3.8 shoulder widths. */
const shoulders = zipped.length ? 3.8 : 0
const videoOf = (name) => {
  if (files.includes(`${name}.mp4`)) return readFile(join(folder, `${name}.mp4`))
  const entry = zipped.find((entry) => entry.name.replace(/\.\w+$/, '').replaceAll('/', '~') === name)
  if (!entry) throw new Error(`${name}: not found`)
  return readZipped(entry)
}

const server = await createServer({
  server: { port: Number(process.env.PORT ?? 4189), strictPort: true, hmr: false, watch: null },
  logLevel: 'silent',
})
await server.listen()
const temporary = await mkdtemp(join(tmpdir(), 'mysign-'))
const film = (index) => join(temporary, `${index}.mjpeg`)
/** This many pictures without any movement. There are 30 per second. */
const [BEFORE, AFTER] = [360, 30]

// First, one browser turns all videos into films. It is closed before the app starts, to save memory.
const maker = await chromium.launch({ channel: 'chrome' })
const page = await maker.newPage()
let body = null
await page.route('**/clip', (route) => route.fulfill({ body, contentType: 'video/mp4' }))
await page.goto(`http://localhost:${server.config.server.port}/research/track.html`)
await page.waitForFunction(() => 'webcamPictures' in window)
for (const [index, { name }] of clips.entries()) {
  body = await videoOf(name)
  const { pictures, rest } = await page.evaluate((shoulders) => window.webcamPictures('/clip', shoulders), shoulders)
  const all = [...Array(BEFORE).fill(rest), ...pictures, ...Array(AFTER).fill(rest)]
  await writeFile(film(index), Buffer.concat(all.map((picture) => Buffer.from(picture, 'base64'))))
}
await maker.close()
await server.close()
console.log(`${clips.length} films are ready`)

const count = { 'says the right word': 0, 'says a wrong word': 0, 'asks, right word among them': 0, 'asks, right word missing': 0, 'no answer': 0 }
for (const [index, { name, word }] of clips.entries()) {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${film(index)}`],
  })
  const app = await browser.newPage({ permissions: ['camera'], viewport: { width: 1280, height: 900 }, locale: 'en-GB' })
  await app.addInitScript((id) => localStorage.setItem('mysign.sign-language', id), language)
  await app.goto('http://localhost:4173/#/talk')
  const answer = app.locator('.board__word, .choice > span')
  await answer.first().waitFor({ timeout: 45_000 }).catch((error) => {
    if (error.name !== 'TimeoutError') throw error // the browser has stopped, so this is no result
  })
  const asked = (await app.locator('.choice').count()) > 0
  const words = (await answer.allInnerTexts()).map((text) => text.trim())
  const right = words.includes(word)
  count[!words.length ? 'no answer' : asked ? `asks, right word ${right ? 'among them' : 'missing'}` : `says ${right ? 'the right' : 'a wrong'} word`]++
  console.log(`${name}: ${word} → ${asked ? 'asks' : 'says'} ${words.join(' / ') || 'nothing'}`)
  if (process.env.PICTURES) await app.screenshot({ path: join(process.env.PICTURES, `${name}.png`) })
  await browser.close()
}
await rm(temporary, { recursive: true })
console.log(JSON.stringify(count))
