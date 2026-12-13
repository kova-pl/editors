// JSON imports widen string literals. Emit an intermediate module so the
// public declaration files preserve exact names and readonly inventories.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const json = readFileSync('../../grammar/spec.json', 'utf8').trim()
mkdirSync('.generated', { recursive: true })
writeFileSync('.generated/contract.ts', 'export default ' + json + ' as const\n')
