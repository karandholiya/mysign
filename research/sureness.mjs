// Collects how sure the American model is, on American signs and on movements it does not know.
// Usage: node research/sureness.mjs <american points> <chosen.json> <signs.json> <other points> <how many> <out.json>
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join, parse } from 'node:path'
import { openScorePage } from './scorePage.mjs'

const [american, chosenFile, signsFile, others, count, output] = process.argv.slice(2)
const chosen = JSON.parse(await readFile(chosenFile, 'utf8'))
const order = JSON.parse(await readFile(signsFile, 'utf8'))
const page = await openScorePage(4185)
const words = await page.page.evaluate(() => window.words)
const known = []
for (const clip of chosen) {
  const answer = await page.run('sureness', join(american, `${parse(clip.name).name}.clip`))
  known.push({ signer: clip.signer, sign: words[order[clip.sign]], ...answer })
}
const hash = (name) => createHash('md5').update(name).digest('hex')
const names = (await readdir(others)).sort((a, b) => hash(a).localeCompare(hash(b))).slice(0, Number(count))
const unknown = []
for (const name of names) {
  const answer = await page.run('sureness', join(others, name))
  unknown.push({ name, ...answer })
}
await page.close()
await writeFile(output, JSON.stringify({ known, unknown }))
