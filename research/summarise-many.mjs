// The same as summarise.mjs, for the large files that lsfb.py makes.
// Usage: node research/summarise-many.mjs <folder with index.json and .bin files> <shard> [shard ...]
//        RAISED=1 node research/summarise-many.mjs <folder> <shard> [shard ...]
// With RAISED, only the clips in raised.json are used, and hands come up before every sign and
// go down after it, see raise.ts.
import { existsSync } from 'node:fs'
import { open, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { openScorePage } from './scorePage.mjs'

const [folder, ...shards] = process.argv.slice(2)
const read = async (name) => JSON.parse(await readFile(join(folder, name), 'utf8'))
const index = await read('index.json')
const chosen = process.env.RAISED ? new Set((await read('raised.json')).clips) : null
const page = await openScorePage(Number(process.env.PORT ?? 4187))
for (const shard of shards) {
  const output = join(folder, `${shard}${chosen ? '.raised' : ''}.f32`)
  if (existsSync(output)) continue
  const clips = Object.entries(index)
    .filter(([name, [place]]) => place === Number(shard) && (!chosen || chosen.has(name)))
    .map(([, clip]) => clip)
    .sort((a, b) => a[1] - b[1])
  const file = await open(join(folder, `${shard}.bin`))
  const rows = []
  for (let i = 0; i < clips.length; i += 50) {
    const some = clips.slice(i, i + 50)
    const parts = []
    for (const [, start, size] of some) {
      const bytes = Buffer.alloc(size)
      await file.read(bytes, 0, size, start)
      parts.push(bytes)
    }
    const sizes = some.map(([, , size]) => size)
    const seeds = chosen && some.map(([, start]) => start)
    for (const row of await page.run('summariseMany', Buffer.concat(parts), sizes, seeds)) {
      rows.push(Float32Array.from(row))
    }
    if (i % 1000 === 0) console.log(`shard ${shard}: ${i} of ${clips.length}`)
  }
  await file.close()
  const all = new Float32Array(rows.length * rows[0].length)
  rows.forEach((row, i) => all.set(row, i * row.length))
  await writeFile(`${output}.part`, all)
  await rename(`${output}.part`, output)
}
await page.close()
console.log('finished')
