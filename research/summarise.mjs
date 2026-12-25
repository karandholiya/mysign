// Saves the description of every tracked clip: the summary of the model and the hands.
// The layer of a language learns from these numbers.
// Usage: node research/summarise.mjs <folder with points> <folder for summaries> [how many clips to wait for]
// To go faster, start several with PORT=4187 PART=1/3, PORT=4188 PART=2/3 and so on.
import { appendFile, mkdir, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { openScorePage } from './scorePage.mjs'

const [points, output, expected = '0'] = process.argv.slice(2)
await mkdir(output, { recursive: true })
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number)
const done = new Set((await readdir(output)).map((name) => name.replace(/\.f32$/, '')))
const page = await openScorePage(Number(process.env.PORT ?? 4187))
let quiet = 0
while (true) {
  const names = (await readdir(points))
    .map((name) => name.replace(/\.clip$/, ''))
    .filter((_, i) => i % parts === part - 1)
  const todo = names.filter((name) => !done.has(name))
  // A file that has just appeared may not be complete yet, so wait a moment.
  await new Promise((resume) => setTimeout(resume, 1000))
  for (const name of todo) {
    const { found, summary } = await page.run('summarise', join(points, `${name}.clip`))
    await writeFile(join(output, `${name}.f32`), Float32Array.from(summary))
    if (found !== 1) await appendFile(`${output}-found.txt`, `${name}\t${found}\n`)
    done.add(name)
  }
  quiet = todo.length ? 0 : quiet + 1
  if (done.size >= Number(expected) || quiet > 60) break
  await new Promise((resume) => setTimeout(resume, 4000))
}
console.log(`${done.size} summaries`)
await page.close()
