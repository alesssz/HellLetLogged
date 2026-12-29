import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['test/unit/**/*.test.ts'] } },
      // Needs the local Supabase stack, with its test users.
      // One file at a time, as they share a user.
      { test: { name: 'api', include: ['test/api/**/*.test.ts'], fileParallelism: false } },
    ],
  },
})
