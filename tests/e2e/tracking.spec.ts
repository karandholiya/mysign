import { expect, test, type Page } from '@playwright/test'
import { preview } from 'vite'
import { stopGraphics } from './helpers'

const part = (page: Page, name: string) => page.locator('.part', { hasText: name })

async function expectTracking(page: Page) {
  for (const name of ['Left hand', 'Right hand', 'Upper body']) {
    await expect(part(page, name)).toHaveAttribute('data-state', 'seen', { timeout: 40_000 })
  }
}

test('tracks both hands and the body from the camera', async ({ page }) => {
  await page.goto('/#/camera')
  await expectTracking(page)
  await expect(page.getByTestId('speed').locator('strong')).toHaveText(/^[1-9]\d*$/)
})

test('puts the skeleton where the hands are, on the correct side', async ({ page }) => {
  await page.goto('/#/camera')
  await expectTracking(page)
  // Count amber (left hand) and cyan (right hand) dots in each half of the camera image.
  const count = await page.evaluate(() => {
    const canvas = document.querySelector('canvas')!
    const { data, width } = canvas
      .getContext('2d')!
      .getImageData(0, 0, canvas.width, canvas.height)
    const result = { amberLeft: 0, amberRight: 0, cyanLeft: 0, cyanRight: 0 }
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] !== 255) continue
      const rgb = [data[i], data[i + 1], data[i + 2]].join()
      const half = (i / 4) % width < width * 0.42 ? 'Left' : 'Right'
      if (rgb === '255,184,28') result[`amber${half}`]++
      if (rgb === '92,225,230') result[`cyan${half}`]++
    }
    return result
  })
  // In the photo the person's right hand is low on the image's left side.
  expect(count.cyanLeft).toBeGreaterThan(200)
  expect(count.cyanRight).toBe(0)
  expect(count.amberRight).toBeGreaterThan(200)
  expect(count.amberLeft).toBe(0)
})

test('sends nothing to any other server', async ({ page, baseURL }) => {
  const answered: string[] = []
  page.on('response', (response) => {
    const url = response.url()
    if (/^https?:/.test(url) && !url.startsWith(baseURL!)) answered.push(url)
  })
  await page.goto('/#/camera')
  await expectTracking(page)
  await page.waitForTimeout(5000) // give MediaPipe time to try its metrics

  // Prove the block works, rather than only that nothing happened to be sent.
  // Each worker has its own network access, so each one is checked too.
  const tryToSend = () =>
    new Promise<string>((resolve) => {
      addEventListener('securitypolicyviolation', (event) => resolve(event.effectiveDirective))
      fetch('https://odml.pa.googleapis.com/v1/log', { method: 'POST' }).catch(() => {})
      setTimeout(() => resolve('not blocked'), 3000)
    })
  const findTrackers = () => page.workers().filter((worker) => worker.url().startsWith('blob:'))
  // There are four until the hands have moved to the graphics chip. On battery, that takes 10 seconds.
  await expect.poll(() => findTrackers().length, { timeout: 40_000 }).toBe(3)
  const trackers = findTrackers()
  const attempts = await Promise.all([
    page.evaluate(tryToSend),
    ...trackers.map((worker) => worker.evaluate(tryToSend)),
  ])
  expect(attempts).toEqual(Array(4).fill('connect-src'))
  expect(answered).toEqual([])
})

test('still tracks after the server is gone', async ({ page }) => {
  const server = await preview({ preview: { port: 4199, strictPort: true }, logLevel: 'error' })
  const address = 'http://localhost:4199/#/camera'
  await page.goto(address)
  await expect(page.getByText('Ready to work offline')).toBeVisible({ timeout: 40_000 })
  await server.close()
  await expect(fetch('http://localhost:4199')).rejects.toThrow()

  await page.reload()
  await expectTracking(page)
})

test('works in French and by keyboard', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Français' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await page.getByRole('link', { name: 'Vérifier ma caméra' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Vérification de la caméra' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Vérification de la caméra' })).toBeVisible()
})

test('works when the graphics chip never gets ready', async ({ page }) => {
  await stopGraphics(page, 'at the start')
  await page.goto('/#/camera')
  await expectTracking(page)
  await expect(page.getByTestId('speed')).toContainText('CPU')
})

test('tells you when a model stops, and starts again', async ({ page }) => {
  await page.addInitScript(() => {
    const send = Worker.prototype.postMessage
    const bodies = new WeakSet<Worker>()
    let images = 0
    Worker.prototype.postMessage = function (this: Worker, data: any, ...rest: any[]) {
      if (data?.message?.model === 'body') bodies.add(this)
      // One lost image is enough: the app waits for its answer.
      if (bodies.has(this) && data?.message?.type === 'detect' && ++images === 20) return
      return (send as Function).call(this, data, ...rest)
    }
  })
  await page.goto('/#/camera')
  await expect(page.getByText('Tracking your movements does not work right now.')).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Try again' }).click()
  await expectTracking(page)
})

test('moves to the graphics chip, and back when it stops', async ({ page }) => {
  await stopGraphics(page, 'later')
  const warnings: string[] = []
  page.on('console', (message) => message.type() === 'warning' && warnings.push(message.text()))
  await page.goto('/#/camera')
  await expect(page.getByTestId('speed')).toContainText('GPU', { timeout: 60_000 })
  await expect(page.getByTestId('speed')).toContainText('CPU', { timeout: 60_000 })
  await expectTracking(page)
  expect(warnings.join()).toContain('The main processor takes over')
})
