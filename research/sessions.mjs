// Groups the Indian clips by recording session, because INCLUDE does not say who signs.
//
// The camera numbered its files. One person signed a whole category in order, a few times
// per sign: Hello 29-32, How are you 33-36, Alright 37-40, ... So a run of numbers that
// continues in the next sign belongs to the same session, and to the same person.
//
// Usage: node research/sessions.mjs <folder with zips> <sessions.json>
import { readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { listZip } from './zip.mjs'

const LARGEST_GAP = 4 // failed takes were deleted, so numbers can be missing
const NEXT_SIGN = 12

const [folder, output] = process.argv.slice(2)
const clips = []
for (const zip of (await readdir(folder)).filter((name) => name.endsWith('.zip'))) {
  for (const { name, size } of await listZip(join(folder, zip))) {
    if (size === 0 || !/\.(mp4|mov)$/i.test(name)) continue
    const [category, sign] = name.split('/')
    const digits = name.split('/').pop().match(/\d+/g) ?? ['0']
    // "MVI_005_4 (2)" is a renamed MVI_0054
    const number = Number(digits[0].length >= 4 ? digits[0] : digits.slice(0, 2).join(''))
    clips.push({ id: name.replace(/\.\w+$/, '').replaceAll('/', '~'), category, sign, number })
  }
}

const groups = []
for (const category of new Set(clips.map((clip) => clip.category))) {
  const inCategory = clips.filter((clip) => clip.category === category)
  const signs = [...new Set(inCategory.map((clip) => clip.sign))].sort((a, b) => (parseInt(a) || 0) - (parseInt(b) || 0))
  signs.forEach((sign, order) => {
    const takes = inCategory.filter((clip) => clip.sign === sign).sort((a, b) => a.number - b.number)
    let group = null
    for (const clip of takes) {
      if (!group || clip.number - group.last > LARGEST_GAP) {
        group = { category, sign, order, first: clip.number, clips: [], next: null, previous: null }
        groups.push(group)
      }
      group.last = clip.number
      group.clips.push(clip.id)
    }
  })
}
// Link every group to the closest group of one of the next signs.
const links = []
for (const from of groups) {
  for (const to of groups) {
    if (to.category !== from.category || to.order <= from.order || to.order > from.order + 3) continue
    const gap = (to.first - from.last + 10000) % 10000
    if (gap > 0 && gap <= NEXT_SIGN * (to.order - from.order)) links.push({ from, to, cost: gap + 20 * (to.order - from.order) })
  }
}
for (const { from, to } of links.sort((a, b) => a.cost - b.cost)) {
  if (from.next || to.previous) continue
  from.next = to
  to.previous = from
}
// Sessions of one category that show the same clothes, so the same person on the same day.
// Seen by eye. Somebody may still appear twice in different clothes: we cannot know that.
const SAME_CLOTHES = {
  Adjectives: [[1, 12], [2, 13], [3, 14], [4, 15], [5, 16], [6, 17], [7, 18], [9, 10, 11]],
  Greetings: [[1, 2], [6, 8]],
  Home: [[2, 5]],
  Jobs: [[4, 5]],
  People: [[5, 9]],
  Places: [[2, 6], [5, 7]],
  Pronouns: [[1, 7]],
  Seasons: [[1, 5], [2, 6], [3, 7], [4, 8]],
}
const sessions = {}
const summary = {}
for (const start of groups.filter((group) => !group.previous)) {
  const members = []
  for (let group = start; group; group = group.next) members.push(group)
  const number = (summary[start.category] ??= []).length + 1
  const same = SAME_CLOTHES[start.category]?.find((list) => list.includes(number))
  const name = `${start.category} ${same?.[0] ?? number}`
  summary[start.category].push(`${number}: ${members.length} signs, ${members.flatMap((m) => m.clips).length} clips (${start.first}-${members.at(-1).last})`)
  for (const id of members.flatMap((member) => member.clips)) sessions[id] = name
}
await writeFile(output, JSON.stringify(sessions))
for (const [category, list] of Object.entries(summary)) console.log(`${category}: ${list.length} sessions\n  ${list.join('\n  ')}`)
console.log(Object.keys(sessions).length, 'clips,', new Set(Object.values(sessions)).size, 'sessions')
