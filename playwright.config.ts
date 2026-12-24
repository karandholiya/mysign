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
  timeout: 60_000,
  fullyParallel: true,
  workers: 2,
  use: {
    baseURL: 'http://localhost:4174',
    channel: 'chrome',
    locale: 'en-GB',
    permissions: ['camera'],
  },
  projects: [
    { name: 'photo', testMatch: 'tracking.spec.ts', use: camera('person.mjpeg') },
    { name: 'signer', testMatch: 'talk.spec.ts', use: camera('signer.mjpeg') },
  ],
  webServer: {
    command: 'npm run preview -- --port 4174 --strictPort --bypass-lock',
    url: 'http://localhost:4174',
    reuseExistingServer: false,
  },
})
