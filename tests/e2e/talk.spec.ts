import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { preview } from 'vite'
import { pretendVoices, said, words } from './helpers'

const accessibilityProblems = async (page: Page) =>
  (await new AxeBuilder({ page }).analyze()).violations.map(({ id }) => id)

test('recognises a real signer, shows the word and says it', async ({ page }) => {
  await pretendVoices(page, [{ lang: 'en-US', localService: true }])
  await page.goto('/#/talk')
  await expect(words(page).first()).toHaveText('girl', { timeout: 45_000 })
  // The sound can also be seen.
  await expect(page.getByText('Speaking', { exact: true })).toBeVisible()
  expect((await said(page))[0]).toBe('girl')
})

test('can undo, repeat and clear', async ({ page }) => {
  await pretendVoices(page, [{ lang: 'en-US', localService: true }])
  await page.goto('/#/talk')
  await expect(words(page)).toHaveCount(2, { timeout: 45_000 })

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(words(page)).toHaveCount(1)
  await page.getByRole('button', { name: 'Say it again' }).click()
  await expect(words(page)).toHaveCount(1)
  expect((await said(page)).slice(0, 3)).toEqual(['girl', 'girl', 'girl'])

  await page.getByRole('button', { name: 'Clear' }).click()
  await expect(page.getByText('Make a sign. The word appears here.')).toBeVisible()
})

test('a wrong word can be changed, and the phrase can fill the screen', async ({ page }) => {
  await pretendVoices(page, [{ lang: 'en-US', localService: true }])
  await page.goto('/#/talk')
  await expect(words(page)).toHaveCount(1, { timeout: 45_000 })
  await page.getByRole('button', { name: 'Wrong word?' }).click()
  const second = page.locator('.question .choice span').first()
  expect(await accessibilityProblems(page)).toEqual([])
  const other = (await second.textContent())!
  await second.click()
  await expect(words(page).first()).toHaveText(other)
  expect(await said(page)).toContain(other)

  await page.getByRole('button', { name: 'Show it large' }).click()
  const large = page.getByRole('dialog', { name: 'Show it large' })
  await expect(large).toContainText(other)
  expect(await accessibilityProblems(page)).toEqual([])
  await large.getByRole('button', { name: 'Turn around' }).click()
  await expect(large.locator('.large__words')).toHaveCSS('rotate', '180deg')
  await page.keyboard.press('Escape')
  await expect(large).toBeHidden()
  await page.getByRole('button', { name: 'Show it large' }).click() // opens again
  await expect(large).toBeVisible()
})

test('never speaks with a voice that needs the internet', async ({ page }) => {
  await pretendVoices(page, [{ lang: 'en-US', localService: false }])
  await page.goto('/#/talk')
  await expect(words(page).first()).toBeVisible({ timeout: 45_000 })
  await expect(page.getByText('no English voice that works offline')).toBeVisible()
  expect(await said(page)).toEqual([])
})

test('the sign engine cannot contact another server either', async ({ page, baseURL }) => {
  const answered: string[] = []
  page.on('response', (response) => {
    const url = response.url()
    if (/^https?:/.test(url) && !url.startsWith(baseURL!)) answered.push(url)
  })
  await page.goto('/#/talk')
  await expect(words(page).first()).toBeVisible({ timeout: 45_000 })

  const workers = page.workers().filter((worker) => worker.url().startsWith('blob:'))
  expect(workers).toHaveLength(4) // hands, body, face and signs
  const attempts = await Promise.all(
    workers.map((worker) =>
      worker.evaluate(
        () =>
          new Promise<string>((resolve) => {
            addEventListener('securitypolicyviolation', (event) => resolve(event.effectiveDirective))
            fetch('https://example.com/', { method: 'POST' }).catch(() => {})
            setTimeout(() => resolve('not blocked'), 3000)
          }),
      ),
    ),
  )
  expect(attempts).toEqual(Array(4).fill('connect-src'))
  expect(answered).toEqual([])
})

test('still recognises signs after the server is gone', async ({ page }) => {
  const server = await preview({ preview: { port: 4198, strictPort: true }, logLevel: 'error' })
  await page.goto('http://localhost:4198/#/camera')
  await expect(page.getByText('Ready to work offline')).toBeVisible({ timeout: 40_000 })
  await server.close()
  await expect(fetch('http://localhost:4198')).rejects.toThrow()

  await page.goto('http://localhost:4198/#/talk')
  await page.reload()
  await expect(words(page).first()).toHaveText('girl', { timeout: 45_000 })

  await page.goto('http://localhost:4198/#/languages')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Indian Sign Language' })).toBeVisible()
})

test('says when the device is too slow', async ({ page }) => {
  // Every picture now takes 0.3 seconds longer.
  await page.addInitScript(() => {
    const original = window.createImageBitmap.bind(window) as (...input: unknown[]) => Promise<ImageBitmap>
    window.createImageBitmap = async (...input: unknown[]) => {
      await new Promise((done) => setTimeout(done, 300))
      return original(...input)
    }
  })
  await page.goto('/#/talk')
  await expect(page.getByText('Your device can’t keep up.')).toBeVisible({ timeout: 45_000 })
})

/** Shows the trackers a changed picture: smaller, or moved. x and y are shares of the picture. */
async function changeCamera(page: Page, change: { size: number; x: number; y: number }) {
  await page.addInitScript(({ size, x, y }) => {
    const original = window.createImageBitmap.bind(window)
    window.createImageBitmap = (async (picture: HTMLVideoElement) => {
      const { videoWidth: width, videoHeight: height } = picture
      const canvas = new OffscreenCanvas(width, height)
      const context = canvas.getContext('2d')!
      context.fillRect(0, 0, width, height)
      context.drawImage(picture, x * width, y * height, size * width, size * height)
      return original(canvas)
    }) as typeof window.createImageBitmap
  }, change)
}

test('asks a signer who is far away to come closer', async ({ page }) => {
  await changeCamera(page, { size: 0.4, x: 0.3, y: 0.5 })
  await page.goto('/#/talk')
  await expect(page.getByText('Come a little closer to the camera.')).toBeVisible({ timeout: 45_000 })
})
