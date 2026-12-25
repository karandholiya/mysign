import { expect, test, type Page } from '@playwright/test'
import { pretendVoices, words } from './helpers'

/**
 * Replaces the browser's speech recognition, because a test has nobody who speaks. The
 * test says things with `hear`. `log` notes when the app starts and stops listening.
 */
async function pretendRecognition(page: Page, { local, installed }: { local: boolean; installed: boolean }) {
  await page.addInitScript(
    ({ local, installed }) => {
      const log: string[] = []
      let active: InstanceType<typeof Pretend> | null = null
      class Pretend {
        lang = ''
        onresult: ((event: unknown) => void) | null = null
        onend: (() => void) | null = null
        start() {
          log.push(`start ${this.lang} local=${(this as { processLocally?: boolean }).processLocally}`)
          active = this
        }
        abort() {
          log.push('stop')
          active = null
          this.onend?.()
        }
      }
      if (local) {
        Object.assign(Pretend.prototype, { processLocally: false })
        Object.assign(Pretend, {
          available: async () => (installed ? 'available' : 'downloadable'),
          install: async () => (installed = true),
        })
      }
      const hear = (transcript: string, isFinal: boolean) =>
        active?.onresult?.({ resultIndex: 0, results: [{ isFinal, 0: { transcript } }] })
      Object.assign(window, { SpeechRecognition: Pretend, webkitSpeechRecognition: Pretend, log, hear })
    },
    { local, installed },
  )
}
type Pretended = { log: string[]; hear: (words: string, isFinal: boolean) => void }
const log = (page: Page) => page.evaluate(() => (window as unknown as Pretended).log)
const hear = (page: Page, words: string, isFinal: boolean) =>
  page.evaluate(([words, isFinal]) => (window as unknown as Pretended).hear(words, isFinal), [words, isFinal] as const)

test('installs the language, then shows what the other person says', async ({ page }) => {
  await pretendRecognition(page, { local: true, installed: false })
  await page.goto('/#/conversation')
  await page.getByRole('button', { name: 'Install this language' }).click()
  await page.getByRole('button', { name: 'Start listening' }).click()
  await expect(page.getByText('Listening', { exact: true })).toBeVisible()

  const captions = page.locator('.captions__text')
  await hear(page, 'would you like', false)
  await expect(captions).toHaveText('would you like')
  await hear(page, 'Would you like some water?', true)
  await expect(captions).toHaveText('Would you like some water?')

  await page.getByRole('button', { name: 'Stop listening' }).click()
  expect(await log(page)).toEqual(['start en-GB local=true', 'stop'])
  await expect(captions).toHaveText('Would you like some water?')
})

test('marks questions, also when the question mark is missing', async ({ page }) => {
  await pretendRecognition(page, { local: true, installed: true })
  await page.goto('/#/conversation')
  await page.getByRole('button', { name: 'Start listening' }).click()
  await hear(page, 'I live near the station', true)
  await hear(page, 'where do you live', true)
  const questions = page.locator('.captions__text p[data-question=true]')
  await expect(questions).toHaveText(['where do you live'])
  // The mark itself can be seen.
  expect(await questions.evaluate((line) => getComputedStyle(line, '::before').content)).toBe('"?"')
})

test('never uses speech recognition that could send sound to a server', async ({ page }) => {
  await pretendRecognition(page, { local: false, installed: false })
  await page.goto('/#/conversation')
  await expect(page.getByText('This browser cannot turn speech into text on this device')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start listening' })).toHaveCount(0)
  expect(await log(page)).toEqual([])
})

test('does not write down its own voice', async ({ page }) => {
  await pretendVoices(page, [{ lang: 'en-US', localService: true }])
  await pretendRecognition(page, { local: true, installed: true })
  await page.goto('/#/conversation')
  await page.getByRole('button', { name: 'Start listening' }).click()
  await expect(words(page).first()).toHaveText('girl', { timeout: 45_000 })
  // It stops listening while it says "girl", and starts again afterwards.
  await expect.poll(async () => (await log(page)).slice(0, 3)).toEqual([
    'start en-GB local=true',
    'stop',
    'start en-GB local=true',
  ])
})
