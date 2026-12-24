import { resolve } from 'node:path'
import { defineConfig } from '@playwright/test'

/** Plays a file as if it were the camera. */
const camera = (file: string) => ({
  launchOptions: {
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      `--use-file-for-fake-video-capture=${resolve('tests/assets', file)}`,
    ],
  },
})

// Tests the built app in the installed Chrome.
export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/prepare-camera.ts',
  timeout: 120_000,
  fullyParallel: true,
  workers: 2,
  use: {
    baseURL: 'http://localhost:4274',
    channel: 'chrome',
    locale: 'en-GB',
    permissions: ['camera'],
  },
  projects: [
    { name: 'photo', testMatch: ['tracking.spec.ts', 'accessibility.spec.ts'], use: camera('person.mjpeg') },
    { name: 'clear sign', testMatch: ['talk.spec.ts', 'conversation.spec.ts', 'languages.spec.ts', 'test-page.spec.ts'], use: camera('girl.mjpeg') },
    { name: 'hard sign', testMatch: 'not-sure.spec.ts', use: camera('touch.mjpeg') },
  ],
  webServer: {
    command: 'npm run preview -- --port 4274 --strictPort --bypass-lock',
    url: 'http://localhost:4274',
    reuseExistingServer: false,
  },
})
