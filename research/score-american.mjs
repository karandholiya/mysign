// Measures the American recogniser on tracked clips of real signers (PopSign test set).
// Usage: node research/score-american.mjs <folder with points> <chosen.json> <signs.json> <results.json>
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, parse } from 'node:path'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

const [folder, chosenFile, signsFile, output] = process.argv.slice(2)
const chosen = JSON.parse(await readFile(chosenFile, 'utf8'))
const order = JSON.parse(await readFile(signsFile, 'utf8'))
const files = new Set(await readdir(folder))

const server = await createServer({ server: { port: 4183, strictPort: true, hmr: false }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
page.on('pageerror', (error) => console.log('page error:', error.message))
await page.route('**/points/*', async (route) => {
  const name = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop())
  await route.fulfill({ body: await readFile(join(folder, name)), contentType: 'application/octet-stream' })
})
await page.goto('http://localhost:4183/research/score.html')
await page.waitForFunction(() => 'scoreClip' in window)
const words = await page.evaluate(() => window.words)

const results = []
for (const clip of chosen) {
  const name = `${parse(clip.name).name}.clip`
  if (!files.has(name)) continue
  const answer = await page.evaluate((url) => window.scoreClip(url), `/points/${encodeURIComponent(name)}`)
  results.push({ name: clip.name, signer: clip.signer, sign: words[order[clip.sign]], ...answer })
}
await browser.close()
await server.close()
await writeFile(output, JSON.stringify(results))

const share = (list, test) => `${((100 * list.filter(test).length) / list.length).toFixed(1)}%`
const place = (guesses, sign) => guesses?.findIndex(({ text }) => text === sign) ?? -1
const best = (r) => r.cuts.toSorted((a, b) => b.images - a.images)[0]?.guesses
const report = (name, list) => {
  const first = (get) => share(list, (r) => place(get(r), r.sign) === 0)
  const three = (get) => share(list, (r) => { const p = place(get(r), r.sign); return p >= 0 && p < 3 })
  console.log(`${name.padEnd(8)} ${String(list.length).padStart(4)} clips | whole clip: right ${first((r) => r.whole)}, in top 3 ${three((r) => r.whole)} | cut by the app: right ${first(best)}, in top 3 ${three(best)}, no sign found ${share(list, (r) => r.cuts.length === 0)}, more than one ${share(list, (r) => r.cuts.length > 1)}`)
}
report('all', results)
for (const signer of [...new Set(results.map((r) => r.signer))].sort()) report(signer, results.filter((r) => r.signer === signer))
const times = results.map((r) => r.ms).sort((a, b) => a - b)
console.log('time per sign, median', times[Math.floor(times.length / 2)], 'ms')
console.log('wrong:', results.filter((r) => place(r.whole, r.sign) !== 0).slice(0, 25).map((r) => `${r.sign}→${r.whole[0].text} (${r.whole[0].chance.toFixed(2)})`).join(', '))
