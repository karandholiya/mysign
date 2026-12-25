import { defineConfig } from 'vitest/config'

/** `npm run exercise isHandInFrame` checks only that exercise. `npm test` leaves them all out. */
export default defineConfig({ test: { include: ['exercises/*.test.ts'] } })
