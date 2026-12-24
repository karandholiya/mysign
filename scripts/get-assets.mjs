// Puts the engines and models in public/ so the app serves them itself.
// Every download is checked against a known SHA-256, so a changed file is refused.
// Use --test to also fetch the photo and the videos used by the browser tests.
import { createHash } from 'node:crypto'
import { appendFile, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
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
  {
    // American signs: MIT licence, by hoyso48. See src/languages/american.ts.
    url: 'https://huggingface.co/sign/kaggle-asl-signs-1st-place/resolve/main/model.tflite',
    to: 'public/signs/american.tflite',
    sha256: 'f55a2bb1ebe6d1e912a98e31c6ef3f995c9ae261f408fe115f2008099d3f0bb7',
  },
]

if (process.argv.includes('--test')) {
  downloads.push({
    url: 'https://storage.googleapis.com/mediapipe-assets/male_full_height_hands.jpg',
    to: 'tests/assets/person.jpg',
    sha256: '8a7fe5be8b90d6078b09913ca28f7e5d342f8d3cde856ab4e3327d2970b887f8',
  })
  // Two Deaf signers from the PopSign ASL v1.0 test set by Georgia Tech (CC BY 4.0). Only
  // these two clips are taken out of the large archives. The model finds "touch" hard.
  const clips = [
    {
      sign: 'girl',
      part: { from: 41702912, size: 963963 },
      sha256: '2a30b563c9cdc89af51d43357466310ce9028199ec9b13e8d56d3cee008db20d',
    },
    {
      sign: 'touch',
      part: { from: 11815936, size: 1449723 },
      sha256: '66c4625151dc556bd32406f0f0bc4b0e0a8f61195c9b9201c0a1787c92decc78',
    },
  ]
  for (const { sign, ...clip } of clips) {
    downloads.push({
      url: `https://signdata.cc.gatech.edu/data/popsign_v1_0/game/test/${sign}.tar`,
      to: `tests/assets/${sign}.mp4`,
      ...clip,
    })
  }
}

const hash = (data) => createHash('sha256').update(data).digest('hex')

async function download({ url, part, to, sha256 }) {
  const target = join(root, to)
  const existing = await readFile(target).catch(() => null)
  if (existing && hash(existing) === sha256) return

  console.log(`Downloading ${to}`)
  const headers = part ? { range: `bytes=${part.from}-${part.from + part.size - 1}` } : {}
  const response = await fetch(url, { headers })
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  const data = Buffer.from(await response.arrayBuffer())
  if (hash(data) !== sha256) throw new Error(`${to}: checksum does not match, file refused`)
  await mkdir(dirname(target), { recursive: true })
  await writeFile(target, data)
}

/** Copies files out of an installed package. */
async function copy(from, to, files) {
  await mkdir(join(root, to), { recursive: true })
  await Promise.all(
    Object.entries(files).map(([name, newName]) =>
      copyFile(join(root, 'node_modules', from, name), join(root, to, newName)),
    ),
  )
}

await Promise.all([
  copy('@mediapipe/tasks-vision/wasm', 'public/mediapipe/wasm', {
    'vision_wasm_module_internal.js': 'vision_wasm_module_internal.js',
    'vision_wasm_module_internal.wasm': 'vision_wasm_module_internal.wasm',
  }),
  // "compat" is the version that also runs in browsers without the newest processor features.
  copy('@litertjs/core/wasm', 'public/litert', {
    'litert_wasm_compat_internal.js': 'litert.js',
    'litert_wasm_compat_internal.wasm': 'litert.wasm',
  }),
  ...downloads.map(download),
])

// The engine is an old-style script. One extra line lets our worker import it.
await appendFile(join(root, 'public/litert/litert.js'), '\nexport default ModuleFactory\n')
