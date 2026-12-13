import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

// Resolve peers and package exports as a consumer inside the workspace package.
export const load = createRequire(new URL('../packages/highlight/package.json', import.meta.url))
const read = file => readFileSync(new URL('../fixtures/' + file, import.meta.url), 'utf8')
export const fixtures = JSON.parse(read('manifest.json')).fixtures.map(item => ({
  ...item, source: read(item.file)
}))
export const unsafeText = `// <script>&"'</script> 你好 🦀`
