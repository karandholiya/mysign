import { useCallback, useEffect, useMemo, useState } from 'react'
import { chooseVoice } from './voices'

/** Browsers load their list of voices in the background. Stop waiting after this time. */
const WAIT_FOR_VOICES_MS = 3000

export interface Speech {
  /**
   * 'missing': no voice for this language works offline here.
   * 'blocked': the browser wants the user to press something before it makes a sound.
   */
  state: 'ready' | 'loading' | 'missing' | 'blocked'
  /** True while a sound plays, so that the screen can show it too. */
  speaking: boolean
  say: (text: string) => void
  stop: () => void
}

/** Speaks aloud with a voice that runs on this device. `language` is a tag such as "en-US". */
export function useSpeech(language: string): Speech {
  const { voices, waiting } = useVoices()
  const voice = useMemo(() => chooseVoice(voices, language), [voices, language])
  const [speaking, setSpeaking] = useState(false)
  const [blocked, setBlocked] = useState(false)

  const stop = useCallback(() => {
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }, [])

  const say = useCallback(
    (text: string) => {
      if (!voice) return
      const words = new SpeechSynthesisUtterance(text)
      words.voice = voice
      words.lang = voice.lang
      words.onstart = () => {
        setBlocked(false)
        setSpeaking(true)
      }
      words.onend = () => setSpeaking(false)
      words.onerror = ({ error }) => {
        setSpeaking(false)
        if (error === 'not-allowed') setBlocked(true)
      }
      window.speechSynthesis.speak(words)
    },
    [voice],
  )

  useEffect(() => stop, [stop]) // be quiet when the screen closes

  const state = voice ? (blocked ? 'blocked' : 'ready') : waiting ? 'loading' : 'missing'
  return { state, speaking, say, stop }
}

function useVoices() {
  const [voices, setVoices] = useState(() => window.speechSynthesis?.getVoices() ?? [])
  const [waited, setWaited] = useState(false)

  useEffect(() => {
    const speech = window.speechSynthesis
    const update = () => setVoices(speech.getVoices())
    speech?.addEventListener('voiceschanged', update)
    const timer = setTimeout(() => {
      if (speech) update() // some browsers load the voices without saying so
      setWaited(true)
    }, WAIT_FOR_VOICES_MS)
    return () => {
      speech?.removeEventListener('voiceschanged', update)
      clearTimeout(timer)
    }
  }, [])

  return { voices, waiting: voices.length === 0 && !waited }
}
