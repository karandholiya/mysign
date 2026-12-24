import { describe, expect, it } from 'vitest'
import { chooseVoice } from './voices'

const voice = (lang: string, localService = true, isDefault = false) => ({
  lang,
  localService,
  default: isDefault,
})

describe('chooseVoice', () => {
  it('never uses a voice that needs the internet', () => {
    expect(chooseVoice([voice('en-US', false)], 'en-US')).toBeNull()
  })

  it('prefers the exact language, then the same language from elsewhere', () => {
    const british = voice('en-GB')
    const american = voice('en-US')
    expect(chooseVoice([british, american], 'en-US')).toBe(american)
    expect(chooseVoice([british], 'en-US')).toBe(british)
  })

  it('understands Android’s way of writing languages', () => {
    const american = voice('en_US')
    expect(chooseVoice([voice('en-GB'), american], 'en-US')).toBe(american)
  })

  it('gives nothing when only other languages are installed', () => {
    expect(chooseVoice([voice('de-DE'), voice('fr-FR')], 'en-US')).toBeNull()
  })
})
