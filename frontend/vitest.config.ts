import { defineConfig } from 'vitest/config'

// The tests in e2e/ belong to Playwright.
export default defineConfig({ test: { include: ['test/**/*.test.ts'] } })
