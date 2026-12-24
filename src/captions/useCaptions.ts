import { useCallback, useEffect, useRef, useState } from 'react'
import { addResults, finish, NO_CAPTIONS } from '../core/captionLog'
import { findPack, localRecognition, type Recognition } from './speechRecognition'

export type CaptionState =
  | 'checking'
  | 'unavailable' // this browser cannot turn speech into text on the device
  | 'not-installed'
  | 'installing'
  | 'ready'
  | 'listening'

export type CaptionProblem = 'microphone-blocked' | 'no-microphone' | 'not-installed' | 'stopped'

const PROBLEMS: Record<string, CaptionProblem> = {
  'not-allowed': 'microphone-blocked',
  'audio-capture': 'no-microphone',
  'service-not-allowed': 'not-installed',
  'language-not-supported': 'not-installed',
}
/** The browser stops listening after a silence. Then we simply start again. */
const HARMLESS = ['no-speech', 'aborted']
const RESTART_MS = 300

/**
 * Turns speech into text on this device. `paused` stops listening for a moment, so that
 * the app does not write down its own voice.
 */
export function useCaptions(lang: string, paused: boolean) {
  const [state, setState] = useState<CaptionState>('checking')
  const [problem, setProblem] = useState<CaptionProblem | null>(null)
  const [captions, setCaptions] = useState(NO_CAPTIONS)
  const latestLang = useRef(lang)
  latestLang.current = lang

  const check = useCallback(async () => {
    const { status } = await findPack(lang)
    if (latestLang.current !== lang) return
    const states = {
      available: 'ready',
      downloadable: 'not-installed',
      downloading: 'installing',
      unavailable: 'unavailable',
    } as const
    setState(states[status])
  }, [lang])

  useEffect(() => {
    setState('checking')
    setProblem(null)
    check().catch((error: unknown) => {
      console.error(error)
      setState('unavailable')
    })
  }, [check])

  /** The browser downloads its own language pack. It may ask the person first. */
  const install = async () => {
    setState('installing')
    setProblem(null)
    try {
      const { options } = await findPack(lang)
      const installed = await localRecognition()!.install(options)
      if (!installed) setProblem('not-installed')
    } catch (error) {
      console.error(error)
      setProblem('not-installed')
    }
    await check()
  }

  const listening = state === 'listening'
  useEffect(() => {
    if (!listening || paused) return
    const Recognition = localRecognition()
    if (!Recognition) return
    let wanted = true
    let recognition: Recognition | null = null
    let timer: ReturnType<typeof setTimeout>

    const stopFor = (reason: CaptionProblem) => {
      wanted = false
      setProblem(reason)
      setState(reason === 'not-installed' ? 'not-installed' : 'ready')
    }
    const listen = () => {
      recognition = new Recognition()
      recognition.lang = lang
      recognition.continuous = true
      recognition.interimResults = true
      recognition.processLocally = true // never send sound to a server
      recognition.onresult = (event) => setCaptions((old) => addResults(old, event))
      recognition.onerror = ({ error }) => {
        if (!HARMLESS.includes(error)) stopFor(PROBLEMS[error] ?? 'stopped')
      }
      recognition.onend = () => {
        setCaptions(finish)
        if (wanted) timer = setTimeout(listen, RESTART_MS)
      }
      try {
        recognition.start()
      } catch (error) {
        console.error(error)
        stopFor('stopped')
      }
    }
    listen()
    return () => {
      wanted = false
      clearTimeout(timer)
      recognition?.abort()
    }
  }, [listening, paused, lang])

  return {
    state,
    problem,
    captions,
    install,
    start: () => {
      setProblem(null)
      setState('listening')
    },
    stop: () => setState('ready'),
    clear: () => setCaptions(NO_CAPTIONS),
  }
}
