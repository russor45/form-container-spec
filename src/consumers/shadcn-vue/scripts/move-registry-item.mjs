// The registry item installs into src/components/base/form-container; this app keeps it in
// src/components/ui/form-container. Moves the fresh copy over the kept one.
import { cpSync, existsSync, rmSync } from 'node:fs'

const from = 'src/components/base/form-container'
const to = 'src/components/ui/form-container'

if (!existsSync(from)) throw new Error(`${from} was not written by the registry install`)
rmSync(to, { recursive: true, force: true })
cpSync(from, to, { recursive: true })
rmSync('src/components/base', { recursive: true, force: true })
console.log(`Moved ${from} to ${to}`)
