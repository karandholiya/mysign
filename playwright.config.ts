import { resolve } from 'node:path'
import { defineConfig } from '@playwright/test'

// Tests the built app in the installed Chrome, with a photo playing as the camera.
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
    launchOptions: {
      args: [
        '--use-fake-device-for-media-stream',
        '--use-fake-ui-for-media-stream',
        `--use-file-for-fake-video-capture=${resolve('tests/assets/person.mjpeg')}`,
      ],
    },
  },
  webServer: {
    command: 'npm run preview -- --port 4174 --strictPort --bypass-lock',
    url: 'http://localhost:4174',
    reuseExistingServer: false,
  },
})
