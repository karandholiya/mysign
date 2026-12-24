type VoiceInfo = Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'default'>

/**
 * Picks a voice for a language such as "en-US".
 *
 * Only voices that run on this device count. Some browser voices send the text to a
 * server, which would break our privacy promise.
 */
export function chooseVoice<Voice extends VoiceInfo>(
  voices: Voice[],
  language: string,
): Voice | null {
  const tag = (lang: string) => lang.replace('_', '-').toLowerCase()
  const wanted = tag(language)
  const base = wanted.split('-')[0]!
  const usable = voices.filter(
    (voice) => voice.localService && tag(voice.lang).split('-')[0] === base,
  )
  const exact = usable.filter((voice) => tag(voice.lang) === wanted)
  const best = exact.length > 0 ? exact : usable
  return best.find((voice) => voice.default) ?? best[0] ?? null
}
