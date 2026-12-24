// Checks that the app reads a pack the same way as make_pack.py wrote it.
// Usage: node research/check-pack.mjs <pack> <summaries> [signs.json]
// It uses the code of the app. The share is higher than in reality: the pack has seen these clips.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { applyLayer } from '../src/core/layer.ts'
import { readPack } from '../src/languages/pack.ts'

const [, , packFile, folder, names = 'research/indian.json'] = process.argv
const bytes = readFileSync(packFile)
const pack = readPack(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
const signs = JSON.parse(readFileSync(names)).signs
let right = 0
let total = 0
for (const file of readdirSync(folder)) {
  const wanted = signs[file.split('~').slice(0, 2).join('~')]?.text
  if (!wanted) continue
  const data = readFileSync(join(folder, file))
  // The first half is the clip as it was made, the second half is mirrored.
  const summary = new Float32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength / 2))
  const scores = applyLayer(pack.layer, summary)
  if (pack.signs[scores.indexOf(Math.max(...scores))].text === wanted) right++
  total++
}
console.log(`${pack.name.en}: ${pack.signs.length} signs, ${right} of ${total} clips it learned from are right`)
