// Saves the sign model's summary of every tracked clip. A language's own layer learns from these.
// Usage: node research/summarise.mjs <folder with points> <folder for summaries> [how many clips to wait for]
import { appendFile, mkdir, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { openScorePage } from './scorePage.mjs'

const [points, output, expected = '0'] = process.argv.slice(2)
await mkdir(output, { recursive: true })
const done = new Set((await readdir(output)).map((name) => name.replace(/\.f32$/, '')))
const page = await openScorePage(Number(process.env.PORT ?? 4187))
let quiet = 0
while (true) {
  const names = (await readdir(points)).map((name) => name.replace(/\.clip$/, ''))
  const todo = names.filter((name) => !done.has(name))
  // A file that has just appeared may not be complete yet, so wait a moment.
  await new Promise((resume) => setTimeout(resume, 1000))
  for (const name of todo) {
    const { found, summaries } = await page.run('summarise', join(points, `${name}.clip`))
    await writeFile(join(output, `${name}.f32`), Float32Array.from(summaries))
    if (found !== 1) await appendFile(`${output}-found.txt`, `${name}\t${found}\n`)
    done.add(name)
  }
  quiet = todo.length ? 0 : quiet + 1
  if (done.size >= Number(expected) || quiet > 60) break
  await new Promise((resume) => setTimeout(resume, 4000))
}
console.log(`${done.size} summaries`)
await page.close()
