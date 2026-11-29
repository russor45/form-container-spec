import { execSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('../..', import.meta.url))

describe('production build', () => {
  const out = mkdtempSync(join(tmpdir(), 'consumer-build-'))
  let bundle = ''

  beforeAll(() => {
    // Vitest sets NODE_ENV=test, which Vite would build into the bundle.
    const env = { ...process.env }
    delete env.NODE_ENV
    execSync(`pnpm exec vite build --outDir "${out}" --emptyOutDir`, { cwd: root, env, stdio: 'pipe' })
    bundle = readdirSync(out, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.js'))
      .map((file) => readFileSync(join(out, file), 'utf8'))
      .join('\n')
  }, 120_000)

  afterAll(() => rmSync(out, { recursive: true, force: true }))

  it('includes the FormContainer', () => expect(bundle).toContain('aria-labelledby'))

  it('replaces process.env in the production bundle', () => expect(bundle).not.toContain('process.env'))

  it('ships no development warning text', () => expect(bundle).not.toContain('[FormContainer]'))
})
