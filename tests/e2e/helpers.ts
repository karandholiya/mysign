import type { Page } from '@playwright/test'

/** Replaces the computer's voices, and notes down everything the app says. */
export async function pretendVoices(page: Page, voices: { lang: string; localService: boolean }[]) {
  await page.addInitScript((list) => {
    const said: string[] = []
    Object.assign(window, { said })
    const speech = window.speechSynthesis
    speech.getVoices = () => list.map((voice) => ({ ...voice, name: voice.lang, default: false, voiceURI: '' }))
    speech.cancel = () => {}
    speech.speak = (words) => {
      said.push(words.text)
      const event = () => new Event('test') as SpeechSynthesisEvent
      setTimeout(() => words.onstart?.(event()), 10)
      setTimeout(() => words.onend?.(event()), 700)
    }
    // The real browser refuses made-up voices, so accept them here.
    window.SpeechSynthesisUtterance = class {
      constructor(public text: string) {}
    } as unknown as typeof SpeechSynthesisUtterance
  }, voices)
}
export const said = (page: Page) => page.evaluate(() => (window as unknown as { said: string[] }).said)
export const words = (page: Page) => page.locator('.board__word')

/** Loses some of the messages to the graphics chip, as if it had stopped without an error. */
export async function stopGraphics(page: Page, after: 'at the start' | 'later') {
  await page.addInitScript((after) => {
    const send = Worker.prototype.postMessage
    const graphics = new WeakSet<Worker>()
    let images = 0
    Worker.prototype.postMessage = function (this: Worker, data: any, ...rest: any[]) {
      if (data?.message?.processor === 'GPU') {
        graphics.add(this)
        if (after === 'at the start') return
      }
      if (graphics.has(this) && data?.message?.type === 'detect' && ++images > 20) return
      return (send as Function).call(this, data, ...rest)
    }
  }, after)
}
