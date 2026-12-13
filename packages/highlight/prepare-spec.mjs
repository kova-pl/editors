import { outputs } from '../../scripts/generate-textmate.mjs'
// JSON imports widen string literals. Emit an intermediate module so the
// public declaration files preserve exact names and readonly inventories.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const json = readFileSync('../../grammar/spec.json', 'utf8').trim()
mkdirSync('.generated', { recursive: true })
writeFileSync('.generated/contract.ts', 'export default ' + json + ' as const\n')

// Share the spec generator's single-match patterns with JS regex engines.
// Regions (comments, strings and interpolation) need native engine rules.
const { repository } = outputs.get('kova.tmLanguage.json')
const patterns = Object.fromEntries(Object.entries(repository)
  .filter(([, rule]) => rule.match)
  .map(([key, rule]) => [key, rule.match]))
writeFileSync('.generated/patterns.ts', 'export default ' + JSON.stringify(patterns) + ' as const\n')
