// Reads single files out of a zip archive without unpacking it.
import { open } from 'node:fs/promises'
import { inflateRaw } from 'node:zlib'
import { promisify } from 'node:util'

const inflate = promisify(inflateRaw)

async function read(file, from, size) {
  const data = Buffer.alloc(size)
  await file.read(data, 0, size, from)
  return data
}

/** Lists the files in an archive: name, size and where they are. */
export async function listZip(path) {
  const file = await open(path)
  try {
    const { size } = await file.stat()
    const tail = await read(file, Math.max(0, size - 65557), Math.min(size, 65557))
    const end = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]))
    if (end < 0) throw new Error(`${path} is not a complete zip archive`)
    const list = await read(file, tail.readUInt32LE(end + 16), tail.readUInt32LE(end + 12))
    const entries = []
    for (let at = 0; at + 46 <= list.length && list.readUInt32LE(at) === 0x02014b50; ) {
      const [nameLength, extraLength, commentLength] = [28, 30, 32].map((o) => list.readUInt16LE(at + o))
      entries.push({
        archive: path,
        name: list.toString('utf8', at + 46, at + 46 + nameLength),
        method: list.readUInt16LE(at + 10),
        packed: list.readUInt32LE(at + 20),
        size: list.readUInt32LE(at + 24),
        start: list.readUInt32LE(at + 42),
      })
      at += 46 + nameLength + extraLength + commentLength
    }
    return entries
  } finally {
    await file.close()
  }
}

/** Reads one file from the archive into memory. */
export async function readZipped({ archive, start, packed, method }) {
  const file = await open(archive)
  try {
    const head = await read(file, start, 30)
    const from = start + 30 + head.readUInt16LE(26) + head.readUInt16LE(28)
    const data = await read(file, from, packed)
    return method === 0 ? data : inflate(data)
  } finally {
    await file.close()
  }
}
