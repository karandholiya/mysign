// Puts the MediaPipe engine and models in public/ so the app serves them itself.
// Every download is checked against a known SHA-256, so a changed file is refused.
// Use --test to also fetch the photo used by the browser tests.
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const models = 'https://storage.googleapis.com/mediapipe-models'

const downloads = [
  {
    url: `${models}/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
    to: 'public/mediapipe/models/hand_landmarker.task',
    sha256: 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1',
  },
  {
    url: `${models}/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task`,
    to: 'public/mediapipe/models/pose_landmarker_lite.task',
    sha256: '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a',
  },
  {
    url: `${models}/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
    to: 'public/mediapipe/models/face_landmarker.task',
    sha256: '64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff',
  },
]

if (process.argv.includes('--test')) {
  downloads.push({
    url: 'https://storage.googleapis.com/mediapipe-assets/male_full_height_hands.jpg',
    to: 'tests/assets/person.jpg',
    sha256: '8a7fe5be8b90d6078b09913ca28f7e5d342f8d3cde856ab4e3327d2970b887f8',
  })
}

const hash = (data) => createHash('sha256').update(data).digest('hex')

async function download({ url, to, sha256 }) {
  const target = join(root, to)
  const existing = await readFile(target).catch(() => null)
  if (existing && hash(existing) === sha256) return

  console.log(`Downloading ${to}`)
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  const data = Buffer.from(await response.arrayBuffer())
  if (hash(data) !== sha256) throw new Error(`${to}: checksum does not match, file refused`)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, data)
}

const wasmFrom = join(root, 'node_modules/@mediapipe/tasks-vision/wasm')
const wasmTo = join(root, 'public/mediapipe/wasm')
await mkdir(wasmTo, { recursive: true })
await Promise.all([
  ...['vision_wasm_module_internal.js', 'vision_wasm_module_internal.wasm'].map((file) =>
    copyFile(join(wasmFrom, file), join(wasmTo, file)),
  ),
  ...downloads.map(download),
])
