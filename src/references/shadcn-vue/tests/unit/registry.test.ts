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
    expect(item.files.map((f) => f.path).sort()).toEqual(listFiles('src/components/base/form-container').sort())
    expect(new Set(item.files.map((f) => f.type))).toEqual(new Set(['registry:component']))
  })

  it('imports only relative files, declared packages, and aliases the CLI rewrites', () => {
    const packages = item.dependencies.map((d) => d.replace(/(?<=.)@.*$/, ''))
    const allowed = new Set(['vue', ...packages, '@/lib/utils', '@/components/ui/button'])
    for (const file of item.files) {
      for (const specifier of importsOf(join(root, file.path))) {
        if (!specifier.startsWith('.')) expect(allowed, `${file.path} imports ${specifier}`).toContain(specifier)
      }
    }
  })

  // The CLI (2.9.0) reads a folder named after one of the consumer's aliases as that alias, and
  // writes its files to the root of the components directory.
  it('has no folder that the CLI would mistake for an alias', () => {
    const reserved = ['composables', 'lib', 'utils', 'ui']
    for (const file of item.files) {
      const folders = file.path.replace('src/components/base/form-container/', '').split('/').slice(0, -1)
      expect(folders.filter((folder) => reserved.includes(folder)), file.path).toEqual([])
    }
  })

  // The button also asks for `reka-ui`. The CLI only merges identical requests, and `pnpm add`
  // given one package twice writes version ranges onto the wrong packages of the consumer.
  it('requests reka-ui the same way the button does', () => {
    expect(item.dependencies.filter((d) => d.startsWith('reka-ui'))).toEqual(['reka-ui'])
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
