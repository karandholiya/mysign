import { expect, test } from '@playwright/test'
import { preview } from 'vite'
import { pretendVoices, said, words } from './helpers'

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
