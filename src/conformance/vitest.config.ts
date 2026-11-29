import { defineConfig } from 'vitest/config'

// Only the Node self-tests run here. The suite itself runs inside an implementation's browser project.
export default defineConfig({
  test: { environment: 'node', include: ['self-test/**/*.test.ts'] },
})
