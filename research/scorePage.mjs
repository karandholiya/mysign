// Opens the app's own recogniser in Chrome, for the scripts that measure it.
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { createServer } from 'vite'

/** `run(name, file, ...rest)` calls a function of score.ts on a file with tracked points. */
export async function openScorePage(port = 4183) {
  const server = await createServer({ server: { port, strictPort: true, hmr: false }, logLevel: 'error' })
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  page.on('pageerror', (error) => console.log('page error:', error.message))
  let current = null
  await page.route('**/current-clip', (route) =>
    route.fulfill({ body: current, contentType: 'application/octet-stream' }),
  )
  await page.goto(`http://localhost:${port}/research/score.html`)
  await page.waitForFunction(() => 'scoreClip' in window)
  return {
    page,
    async run(name, file, ...rest) {
      current = await readFile(file)
      return page.evaluate(([name, rest]) => window[name]('/current-clip', ...rest), [name, rest])
    },
    async close() {
      await browser.close()
      await server.close()
    },
  }
}
