import { execSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

interface RegistryFile {
  path: string
  type: string
  target: string
}

interface RegistryItem {
  name: string
  type: string
  dependencies: string[]
  registryDependencies: string[]
  files: RegistryFile[]
}

const root = fileURLToPath(new URL('../..', import.meta.url))
const registry = JSON.parse(readFileSync(join(root, 'registry.json'), 'utf8')) as { items: RegistryItem[] }
const item = registry.items.find((i) => i.name === 'form-container')!

function listFiles(directory: string): string[] {
  return readdirSync(join(root, directory), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
}

/** Specifiers of `from '…'`, `import '…'` and `import('…')`. */
function importsOf(path: string): string[] {
  const source = readFileSync(path, 'utf8')
  return [...source.matchAll(/(?:\bfrom\s+|\bimport\s*\(\s*|^import\s+)['"]([^'"]+)['"]/gm)].map((match) => match[1]!)
}

describe('registry item form-container', () => {
  it('lists every file of the form-container folder, in order, and nothing else', () => {
    expect(item.files.map((f) => f.path)).toEqual(listFiles('registry/new-york-v4/ui/form-container').sort())
    expect(new Set(item.files.map((f) => f.type))).toEqual(new Set(['registry:ui']))
  })

  it('imports only relative files, declared packages, and aliases the CLI rewrites', () => {
    const packages = item.dependencies.map((d) => d.replace(/(?<=.)@.*$/, ''))
    const allowed = new Set(['react', 'react-dom', ...packages, '@/lib/utils', '@/registry/new-york-v4/ui/button'])
    for (const file of item.files) {
      for (const specifier of importsOf(join(root, file.path))) {
        if (!specifier.startsWith('.')) expect(allowed, `${file.path} imports ${specifier}`).toContain(specifier)
      }
    }
  })

  // Without a target, the CLI (4.23.1) writes every file into the root of a renamed `ui` folder.
  it('targets one folder under the consumer ui alias', () => {
    for (const file of item.files) {
      expect(file.target).toBe(file.path.replace('registry/new-york-v4/ui/', '@ui/'))
    }
  })

  // Next.js does not resolve `./file.js` to a TypeScript source.
  it('imports its own files without an extension', () => {
    for (const file of item.files) {
      for (const specifier of importsOf(join(root, file.path))) {
        if (specifier.startsWith('.')) expect(specifier, file.path).not.toMatch(/\.[cm]?[jt]sx?$/)
      }
    }
  })

  // The CLI rebuilds each path from the consumer's aliases. With subfolders it can scatter the
  // files, which breaks the relative imports between them. One folder stays together everywhere.
  it('keeps every file in one folder, so the CLI cannot scatter them', () => {
    for (const file of item.files) {
      expect(file.path.replace('registry/new-york-v4/ui/form-container/', ''), file.path).not.toContain('/')
    }
  })

  // The button asks for `radix-ui` too. The CLI only merges identical requests.
  it('requests radix-ui the same way the button does', () => {
    expect(item.dependencies.filter((d) => d.startsWith('radix-ui'))).toEqual(['radix-ui'])
  })

  it('is a ui item with kebab-case file names, as shadcn’s own components are', () => {
    expect(item.type).toBe('registry:ui')
    for (const file of item.files) expect(file.path).toMatch(/\/[a-z0-9-]+\.tsx?$/)
  })

  it('declares the button it depends on', () => {
    expect(item.registryDependencies).toEqual(['button'])
  })

  it('the committed registry output is up to date', () => {
    const out = mkdtempSync(join(tmpdir(), 'registry-'))
    try {
      execSync(`pnpm exec shadcn build --output "${out}"`, { cwd: root, stdio: 'pipe' })
      expect(readFileSync(join(out, 'form-container.json'), 'utf8'))
        .toBe(readFileSync(join(root, 'public/r/form-container.json'), 'utf8'))
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  }, 60_000)
})
