// Checks the suites against the requirements catalog and regenerates COVERAGE.md.
// Pass --no-write to check only.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { requirements } from '../src/requirements.ts'
import { analyse, coverageMarkdown } from './coverage.mjs'

const suites = new URL('../src/suites/', import.meta.url)
const sources = readdirSync(suites)
  .filter((file) => file.endsWith('.ts'))
  .sort()
  .map((file) => ({ file, text: readFileSync(new URL(file, suites), 'utf8') }))

const { problems, tests } = analyse(requirements, sources)

if (!process.argv.includes('--no-write')) {
  writeFileSync(fileURLToPath(new URL('../COVERAGE.md', import.meta.url)), coverageMarkdown(requirements, tests))
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

const automated = requirements.filter((r) => r.check === 'auto').length
console.log(`All ${automated} automated requirements have tests.`)
