// How well does the app work on a slow phone or computer that sees fewer images per second?
// Usage: node research/slower.mjs <folder with points> <results.json of score-american.mjs>
// To go faster, start several with PORT=4187 PART=1/2 and PORT=4188 PART=2/2.
import { readFile } from 'node:fs/promises'
import { join, parse } from 'node:path'
import { openScorePage } from './scorePage.mjs'

const EVERY = [1, 2, 3, 4] // keep every image, every second, ...
const [folder, resultsFile] = process.argv.slice(2)
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number)
const clips = JSON.parse(await readFile(resultsFile, 'utf8')).filter((_, i) => i % parts === part - 1)
const page = await openScorePage(Number(process.env.PORT ?? 4187))
const count = EVERY.map(() => ({ right: 0, top3: 0 }))
for (const { name, sign } of clips) {
  const answers = await page.run('scoreSlower', join(folder, `${parse(name).name}.clip`), EVERY)
  answers.forEach((words, i) => {
    if (words[0] === sign) count[i].right++
    if (words.includes(sign)) count[i].top3++
  })
}
await page.close()
count.forEach(({ right, top3 }, i) =>
  console.log(`${30 / EVERY[i]} images per second, ${clips.length} clips: right ${right}, in top 3 ${top3}`),
)
