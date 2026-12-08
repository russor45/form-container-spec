import { execSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

interface RegistryFile {
  path: string
  type: string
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
  it('lists every file of the form-container folder, and nothing else', () => {
    expect(item.files.map((f) => f.path).sort()).toEqual(listFiles('registry/new-york-v4/ui/form-container').sort())
    expect(new Set(item.files.map((f) => f.type))).toEqual(new Set(['registry:ui']))
  })

  it('imports only relative files, declared packages, and aliases the CLI rewrites', () => {
    const packages = item.dependencies.map((d) => d.replace(/(?<=.)@.*$/, ''))
    const allowed = new Set(['vue', ...packages, '@/lib/utils', '@/registry/new-york-v4/ui/button'])
    for (const file of item.files) {
      for (const specifier of importsOf(join(root, file.path))) {
        if (!specifier.startsWith('.')) expect(allowed, `${file.path} imports ${specifier}`).toContain(specifier)
      }
    }
  })

  // The CLI (2.9.0) rebuilds each path from the consumer's aliases. With subfolders it scatters the
  // files (for `~/` or relocated aliases, and for a folder named like an alias), which breaks the
  // relative imports between them. One folder is kept together under every setup.
  it('keeps every file in one folder, so the CLI cannot scatter them', () => {
    for (const file of item.files) {
      expect(file.path.replace('registry/new-york-v4/ui/form-container/', ''), file.path).not.toContain('/')
    }
  })

  // The button also asks for `reka-ui`. The CLI only merges identical requests, and `pnpm add`
  // given one package twice writes version ranges onto the wrong packages of the consumer.
  it('requests reka-ui the same way the button does', () => {
    expect(item.dependencies.filter((d) => d.startsWith('reka-ui'))).toEqual(['reka-ui'])
  })

  // As shadcn-vue's own components. Its `registry/<style>/ui/` paths and imports, which the files here
  // follow, are what the CLI maps onto a renamed `ui` alias.
  it('is a ui item', () => {
    expect(item.type).toBe('registry:ui')
  })

  it('declares the button it depends on', () => {
    expect(item.registryDependencies).toEqual(['button'])
  })

  it('the committed registry output is up to date', () => {
    const out = mkdtempSync(join(tmpdir(), 'registry-'))
    try {
      execSync(`pnpm exec shadcn-vue build --output "${out}"`, { cwd: root, stdio: 'pipe' })
      expect(readFileSync(join(out, 'form-container.json'), 'utf8'))
        .toBe(readFileSync(join(root, 'public/r/form-container.json'), 'utf8'))
    } finally {
      rmSync(out, { recursive: true, force: true })
    }
  }, 60_000)
})
