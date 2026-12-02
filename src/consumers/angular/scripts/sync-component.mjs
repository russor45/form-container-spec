// Copies the reference's component source over the installed copy, the way a package update would.
// The copy is committed and never edited here: change the reference, then run `pnpm component:sync`.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url))
const reference = path('../../../reference-implementations/angular/src/')
const target = path('../src/components/base/form-container/')

rmSync(target, { recursive: true, force: true })
mkdirSync(target, { recursive: true })

for (const file of readdirSync(`${reference}lib`)) {
  writeFileSync(`${target}${file}`, readFileSync(`${reference}lib/${file}`, 'utf8'))
}

// The public entry point, one level up in the reference, sits beside the files here.
const entry = readFileSync(`${reference}public-api.ts`, 'utf8').replaceAll("'./lib/", "'./")
writeFileSync(`${target}index.ts`, `// Copied by scripts/sync-component.mjs. Do not edit.\n${entry}`)

console.log(`Copied ${readdirSync(target).length} files to src/components/base/form-container`)
