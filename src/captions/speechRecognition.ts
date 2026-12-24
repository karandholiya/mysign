import type { Results } from '../core/captionLog'

/**
 * The parts of the browser's speech recognition that we use. TypeScript does not know the
 * newest ones yet.
 */
export type PackStatus = 'available' | 'downloadable' | 'downloading' | 'unavailable'

interface PackOptions {
  langs: string[]
  processLocally: true
  quality?: 'command' | 'dictation' | 'conversation'
}

export interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  processLocally: boolean
  onresult: ((event: Results) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}

interface RecognitionClass {
  new (): Recognition
  prototype: Recognition
  available(options: PackOptions): Promise<PackStatus>
  install(options: PackOptions): Promise<boolean>
}

/**
 * Only returns speech recognition that can run on this device. Browsers without
 * `processLocally` would ignore that wish and send the sound to a server.
 */
export function localRecognition(): RecognitionClass | null {
  const found = (window as { SpeechRecognition?: RecognitionClass }).SpeechRecognition
  const isLocal =
    found && 'processLocally' in found.prototype && 'available' in found && 'install' in found
  return isLocal ? found : null
}

/** The best quality this browser has for a language, and whether it is installed. */
export async function findPack(lang: string): Promise<{ status: PackStatus; options: PackOptions }> {
  const options: PackOptions = { langs: [lang], processLocally: true }
  const recognition = localRecognition()
  if (!recognition) return { status: 'unavailable', options }
  for (const quality of ['conversation', 'dictation'] as const) {
    const status = await recognition.available({ ...options, quality })
    if (status !== 'unavailable') return { status, options: { ...options, quality } }
  }
  return { status: await recognition.available(options), options }
}
