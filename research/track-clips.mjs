// Follows every video with the app's own tracker and saves only the movement points.
//
// Usage: node research/track-clips.mjs <folder with videos or zips> <folder for points> [options]
//   --gpu 1     windows that use the graphics chip
//   --cpu 0     extra windows that use only the processor
//   --shoulders 3.6  cut the video to an area around a signer who stands far away
//   --every 3   like a slow device: track only every third image
//   --reverse   start at the end, to share the work with a second run
//   --mixed     take the clips from zips in a mixed order too, for a fair sample
//   --limit 60  stop after this many clips
//   --expect 44 keep waiting for more zip archives until there are this many
import { createHash } from 'node:crypto'
import { access, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import { listZip, readZipped } from './zip.mjs'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    gpu: { type: 'string', default: '1' },
    cpu: { type: 'string', default: '0' },
    shoulders: { type: 'string', default: '0' },
    every: { type: 'string', default: '1' },
    mixed: { type: 'boolean', default: false },
    reverse: { type: 'boolean', default: false },
    limit: { type: 'string', default: 'Infinity' },
    expect: { type: 'string', default: '0' },
    port: { type: 'string', default: '4181' },
  },
})
const [from, to] = positionals
await mkdir(to, { recursive: true })
const done = new Set((await readdir(to)).map((name) => name.replace(/\.clip$/, '')))
const isVideo = (name) => /\.(mp4|mov|webm)$/i.test(name)
const wait = (ms) => new Promise((resume) => setTimeout(resume, ms))
const exists = (path) => access(path).then(() => true, () => false)

/** Clips still to do: { id, read }. */
const todo = []
const seenArchives = new Set()

async function lookForClips() {
  const files = await readdir(from)
  if (files.some((name) => name.endsWith('.zip'))) {
    for (const name of files.filter((name) => name.endsWith('.zip') && !seenArchives.has(name))) {
      seenArchives.add(name)
      for (const entry of await listZip(join(from, name))) {
        if (!isVideo(entry.name) || entry.size === 0) continue
        const id = entry.name.replace(/\.\w+$/, '').replaceAll('/', '~')
        if (!done.has(id)) todo.push({ id, read: () => readZipped(entry) })
      }
    }
  } else if (seenArchives.size === 0) {
    seenArchives.add('folder')
    // A mixed but repeatable order, so that the first part is already a fair sample.
    const videos = files.filter(isVideo).sort((a, b) => mixed(a).localeCompare(mixed(b)))
    for (const name of videos) {
      const id = basename(name).replace(/\.\w+$/, '')
      if (!done.has(id)) todo.push({ id, read: () => readFile(join(resolve(from), name)) })
    }
  }
}
const mixed = (name) => createHash('md5').update(name).digest('hex')
const waitingForMore = () => seenArchives.size < Number(values.expect)
await lookForClips()
if (values.mixed) todo.sort((a, b) => mixed(a.id).localeCompare(mixed(b.id)))
console.log(`${done.size} clips done before, ${todo.length} to do now`)

const server = await createServer({
  server: { port: Number(values.port), strictPort: true, hmr: false },
  logLevel: 'silent',
})
await server.listen()
const started = Date.now()
let finished = 0
let images = 0

/** Long runs slowly fill up the memory, so every window is replaced after this many clips. */
const CLIPS_PER_WINDOW = 80

async function openWindow(processor) {
  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  page.on('pageerror', (error) => console.log('page error:', error.message))
  const clip = { current: null }
  await page.route('**/clip', (route) => route.fulfill({ body: clip.current, contentType: 'video/mp4' }))
  await page.goto(`http://localhost:${values.port}/research/track.html#${processor}`)
  await page.waitForFunction(() => 'trackClip' in window)
  await page.evaluate(() => window.start())
  return { browser, page, clip, used: 0 }
}

async function work(processor) {
  let open = await openWindow(processor)
  while (finished < Number(values.limit)) {
    const next = values.reverse ? todo.pop() : todo.shift()
    if (!next) {
      if (!waitingForMore()) break
      await wait(10_000)
      await lookForClips()
      continue
    }
    if (await exists(join(to, `${next.id}.clip`))) continue
    if (open.used++ >= CLIPS_PER_WINDOW || !open.browser.isConnected()) {
      await open.browser.close().catch(() => {})
      open = await openWindow(processor)
    }
    try {
      open.clip.current = await next.read()
      const { data, ...info } = await open.page.evaluate(
        ([shoulders, every]) => window.trackClip('/clip', shoulders, every),
        [Number(values.shoulders), Number(values.every)],
      )
      await writeFile(join(to, `${next.id}.clip`), Buffer.from(data, 'base64'))
      images += info.images
      finished++
      if (finished <= 2 || finished % 50 === 0) {
        const speed = images / ((Date.now() - started) / 1000)
        console.log(`${finished} done, ${todo.length} waiting | ${next.id} ${JSON.stringify(info)} | ${speed.toFixed(1)} images/s`)
      }
    } catch (error) {
      console.log(`FAILED ${next.id}: ${String(error).slice(0, 200)}`)
      open.used = Infinity // continue in a fresh window
      next.tries = (next.tries ?? 0) + 1
      if (next.tries < 3) todo.push(next)
      await wait(2000)
    }
  }
  await open.browser.close()
}

const windows = (count, processor) => Array.from({ length: Number(count) }, () => work(processor))
await Promise.all([...windows(values.gpu, 'gpu'), ...windows(values.cpu, 'cpu')])
console.log(`finished: ${finished} clips, ${images} images in ${((Date.now() - started) / 60000).toFixed(1)} min`)
await server.close()
